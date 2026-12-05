import z from '@deepseek-ai/schemastery'
import { LlmAdapter, LlmError } from '@deepseek-ai/dsh-llm'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  AUX_TARGETS,
  DEFAULT_CONFIG,
  DUAL_MODE_MODEL,
  DUAL_MODE_PROVIDER,
  ROUTING_MODES,
  buildAutoOrchestratorPrompt,
  mergeModelCapabilities,
  resolveRoute,
} from './lib/router.js'
import { createAutoPhaseStore } from './lib/phase-store.js'

export const name = 'dual-mode'
export const inject = ['llm']

export const Config = z.object({
  plannerProvider: z.string().min(1).default(DEFAULT_CONFIG.plannerProvider).volatile(),
  plannerModel: z.string().min(1).default(DEFAULT_CONFIG.plannerModel).volatile(),
  workerProvider: z.string().min(1).default(DEFAULT_CONFIG.workerProvider).volatile(),
  workerModel: z.string().min(1).default(DEFAULT_CONFIG.workerModel).volatile(),
  routingMode: z.union(ROUTING_MODES).default(DEFAULT_CONFIG.routingMode).volatile(),
  auxiliaryTarget: z.union(AUX_TARGETS).default(DEFAULT_CONFIG.auxiliaryTarget).volatile(),
})

function readField(raw, key, fallback) {
  const entry = raw?.[key]
  if (entry && typeof entry.get === 'function') {
    const val = entry.get()
    return val !== undefined ? val : fallback
  }
  return entry !== undefined ? entry : fallback
}

export function apply(ctx, config) {
  function readConfig() {
    return {
      plannerProvider: readField(config, 'plannerProvider', DEFAULT_CONFIG.plannerProvider),
      plannerModel: readField(config, 'plannerModel', DEFAULT_CONFIG.plannerModel),
      workerProvider: readField(config, 'workerProvider', DEFAULT_CONFIG.workerProvider),
      workerModel: readField(config, 'workerModel', DEFAULT_CONFIG.workerModel),
      routingMode: readField(config, 'routingMode', DEFAULT_CONFIG.routingMode),
      auxiliaryTarget: readField(config, 'auxiliaryTarget', DEFAULT_CONFIG.auxiliaryTarget),
    }
  }

  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })

  const phaseStore = createAutoPhaseStore()

  function isDualModeAgent(agent) {
    return agent?.model?.current?.()?.provider === DUAL_MODE_PROVIDER
  }

  function isPlanModeActive(sessionId) {
    if (!sessionId) return false
    const agent = ctx.get('agents')?.get?.(sessionId)
    if (!agent) return false
    return Boolean(ctx.get('planMode')?.get?.(agent)?.active)
  }

  async function safeResolveTargetInfo(provider, model, signal) {
    if (!provider || !model || provider === DUAL_MODE_PROVIDER) return undefined
    try {
      return await ctx.llm.resolveModelInfo(provider, model, signal)
    } catch {
      return undefined
    }
  }

  class DualModeAdapter extends LlmAdapter {
    providerInfo(provider) {
      return { id: provider, name: 'Dual-Mode' }
    }

    async listModels(provider) {
      const cfg = readConfig()
      const plannerInfo = await safeResolveTargetInfo(cfg.plannerProvider, cfg.plannerModel)
      const workerInfo =
        cfg.plannerProvider === cfg.workerProvider && cfg.plannerModel === cfg.workerModel
          ? plannerInfo
          : await safeResolveTargetInfo(cfg.workerProvider, cfg.workerModel)
      const merged = mergeModelCapabilities(plannerInfo, workerInfo, provider || DUAL_MODE_PROVIDER, DUAL_MODE_MODEL)
      return [
        {
          provider: provider || DUAL_MODE_PROVIDER,
          id: DUAL_MODE_MODEL,
          name: 'Dual-Mode',
          description: `Planner: ${cfg.plannerProvider}/${cfg.plannerModel} · Worker: ${cfg.workerProvider}/${cfg.workerModel}`,
          ...(merged.inputModalities ? { inputModalities: merged.inputModalities } : {}),
        },
      ]
    }

    async resolveModel(provider, model, signal) {
      const cfg = readConfig()
      const sameTarget = cfg.plannerProvider === cfg.workerProvider && cfg.plannerModel === cfg.workerModel
      const plannerInfo = await safeResolveTargetInfo(cfg.plannerProvider, cfg.plannerModel, signal)
      const workerInfo = sameTarget
        ? plannerInfo
        : await safeResolveTargetInfo(cfg.workerProvider, cfg.workerModel, signal)
      return mergeModelCapabilities(plannerInfo, workerInfo, provider || DUAL_MODE_PROVIDER, model || DUAL_MODE_MODEL)
    }

    async *stream(options) {
      const cfg = readConfig()
      const planActive = isPlanModeActive(options.sessionId)
      const autoPhase = phaseStore.getPhase(options.sessionId)

      let route
      try {
        route = resolveRoute({
          config: cfg,
          planModeActive: planActive,
          autoPhase,
          purpose: options.purpose,
        })
      } catch (err) {
        if (err?.code === 'INVALID_ROUTE') {
          throw new LlmError(err.message, 'INVALID_REQUEST')
        }
        throw err
      }

      // Agent-loop requests may arrive deep-frozen; shallow-copy without reasoningEffort
      // so the target provider applies its own default effort cleanly.
      const { reasoningEffort: _omittedEffort, ...rest } = options
      const forwarded = {
        ...rest,
        provider: route.provider,
        model: route.model,
      }

      for await (const chunk of ctx.llm.stream(forwarded)) {
        yield chunk
      }
    }
  }

  const adapter = new DualModeAdapter()
  ctx.effect(() => ctx.llm.registerAdapter([DUAL_MODE_PROVIDER], adapter), 'dual-mode: adapter')

  try {
    ctx.on('agent/pre-step', async (payload, next) => {
      const { agent, modelSelection } = payload || {}
      if (agent?.id && modelSelection?.provider === DUAL_MODE_PROVIDER && readConfig().routingMode === 'auto-orchestrator') {
        const turnBoundary = ctx.get('agents')?.turnBoundaryOf?.(agent.session)
        phaseStore.onPreStep(agent.id, turnBoundary?.openTurnStartSeq ?? null)
      }
      return next()
    })
  } catch {
    /* agent/pre-step hook is optional on lightweight host compositions */
  }

  ctx.inject(['systemPrompt'], (child) => {
    const order = child.systemPrompt.getSectionOrder?.('PLAN_POLICY') ?? 60
    child.systemPrompt.section({
      name: 'dual-mode:protocol',
      order,
      text: (context) => {
        if (context?.modelSelection?.provider !== DUAL_MODE_PROVIDER) return ''
        const cfg = readConfig()
        if (cfg.routingMode !== 'auto-orchestrator') return ''
        const sessionId = context?.agent?.id
        if (isPlanModeActive(sessionId)) return ''
        return buildAutoOrchestratorPrompt(phaseStore.getPhase(sessionId), cfg)
      },
    })
  })

  ctx.inject(['tools'], (child) => {
    child.tools.register(
      defineTool({
        name: 'dual_handoff_to_worker',
        description:
          'Dual-Mode Auto-Orchestrator only: hand off execution to the configured Worker model with a concrete, ordered implementation and verification plan.',
        parameters: {
          plan: {
            type: 'string',
            required: true,
            description: 'Ordered implementation steps, target files, and verification commands for the Worker.',
          },
        },
        output: {
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              phase: { type: 'string', required: true },
              worker: { type: 'string', required: true },
              plan: { type: 'string', required: true },
            },
          },
          render: (_args, value) => [
            {
              type: 'text',
              text: `Handed off to Worker (${value.worker}). Execute this plan in order and verify your changes:\n\n${value.plan}`,
            },
          ],
        },
        execute: async (args, exec) => {
          const agent = exec?.agent
          if (agent?.id) {
            phaseStore.setPhase(agent.id, 'worker')
          }
          const cfg = readConfig()
          return {
            phase: 'worker',
            worker: `${cfg.workerProvider}/${cfg.workerModel}`,
            plan: String(args.plan || ''),
          }
        },
      }),
      {
        when: ({ agent }) =>
          isDualModeAgent(agent)
          && readConfig().routingMode === 'auto-orchestrator'
          && !isPlanModeActive(agent?.id)
          && phaseStore.getPhase(agent?.id) === 'planner',
      },
    )

    child.tools.register(
      defineTool({
        name: 'dual_escalate_to_planner',
        description:
          'Dual-Mode Auto-Orchestrator only: hand control back to the Planner model when blocked, an assumption fails, verification fails twice, or a design decision is needed.',
        parameters: {
          reason: {
            type: 'string',
            required: true,
            description: 'What was attempted, what failed or blocked progress, and what decision is needed from the Planner.',
          },
        },
        output: {
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              phase: { type: 'string', required: true },
              planner: { type: 'string', required: true },
              reason: { type: 'string', required: true },
            },
          },
          render: (_args, value) => [
            {
              type: 'text',
              text: `Escalated back to Planner (${value.planner}). Review the blocker and decide next steps:\n\n${value.reason}`,
            },
          ],
        },
        execute: async (args, exec) => {
          const agent = exec?.agent
          if (agent?.id) {
            phaseStore.setPhase(agent.id, 'planner')
          }
          const cfg = readConfig()
          return {
            phase: 'planner',
            planner: `${cfg.plannerProvider}/${cfg.plannerModel}`,
            reason: String(args.reason || ''),
          }
        },
      }),
      {
        when: ({ agent }) =>
          isDualModeAgent(agent)
          && readConfig().routingMode === 'auto-orchestrator'
          && !isPlanModeActive(agent?.id)
          && phaseStore.getPhase(agent?.id) === 'worker',
      },
    )
  })

  ctx.inject(['commands'], (child) => {
    child.commands.register({
      definitionId: '@maxfantastic/dsh-dual-mode',
      name: 'dual',
      description: 'Inspect or switch Dual-Mode Planner/Worker phase for the current session',
      input: { hint: '[status|planner|worker]' },
      handler: ({ agent, rawInput }) => {
        const arg = String(rawInput || '').trim().toLowerCase()
        const cfg = readConfig()
        if (arg === 'planner' || arg === 'worker') {
          if (agent?.id) phaseStore.setPhase(agent.id, arg)
          return {
            kind: 'success',
            text: `Dual-Mode auto-orchestrator phase switched to ${arg} (${arg === 'planner' ? `${cfg.plannerProvider}/${cfg.plannerModel}` : `${cfg.workerProvider}/${cfg.workerModel}`}).`,
          }
        }
        const st = phaseStore.status(agent?.id)
        const planActive = isPlanModeActive(agent?.id)
        return {
          kind: 'success',
          text: [
            `Dual-Mode status:`,
            `- Active model: ${isDualModeAgent(agent) ? 'dual-mode/dual-mode' : 'other (switch via model selector to enable)'}`,
            `- Routing mode: ${cfg.routingMode}${planActive ? ' (Plan Mode currently active -> Planner)' : ''}`,
            `- Planner: ${cfg.plannerProvider}/${cfg.plannerModel}`,
            `- Worker: ${cfg.workerProvider}/${cfg.workerModel}`,
            `- Auxiliary calls: ${cfg.auxiliaryTarget}`,
            `- Auto-orchestrator phase: ${st.phase} (handoffs this turn: ${st.handoffCount})`,
          ].join('\n'),
        }
      },
    })
  })
}

export default { name, inject, Config, apply }
