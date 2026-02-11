/**
 * SEO Optimizer Agent
 *
 * Analyzes content and provides SEO recommendations including
 * keyword optimization, meta descriptions, title tags, and readability scoring.
 * No LLM API key needed — uses runless capabilities.
 *
 * Run with: npx tsx src/agent.ts
 */
import 'dotenv/config'
import { Agent, run } from '@openserv-labs/sdk'
import { provision, triggers } from '@openserv-labs/client'
import { z } from 'zod'

const agent = new Agent({
  systemPrompt: `You are an expert SEO analyst. You analyze content and provide actionable, data-driven SEO recommendations. Focus on practical improvements that will directly impact search rankings. Be specific with keyword suggestions — include long-tail variations. Always consider search intent and user experience alongside technical SEO factors.`
})

// Full SEO audit — structured output with all recommendations
agent.addCapability({
  name: 'seo_audit',
  description:
    'Perform a comprehensive SEO audit of the provided content. Analyze keyword usage, heading structure, readability, meta data quality, internal linking opportunities, and content gaps. Return specific, actionable recommendations ranked by impact.',
  inputSchema: z.object({
    content: z.string().describe('The article or page content to audit'),
    target_keyword: z
      .string()
      .optional()
      .describe('Primary keyword to optimize for, if known')
  }),
  outputSchema: z.object({
    overall_score: z
      .number()
      .min(0)
      .max(100)
      .describe('Overall SEO score from 0-100'),
    title_tag: z.object({
      suggestion: z.string().describe('Recommended title tag (50-60 chars)'),
      reasoning: z.string().describe('Why this title works for SEO')
    }),
    meta_description: z.object({
      suggestion: z
        .string()
        .describe('Recommended meta description (150-160 chars)'),
      reasoning: z.string().describe('Why this meta description works')
    }),
    keywords: z.object({
      primary: z.string().describe('Recommended primary keyword'),
      secondary: z
        .array(z.string())
        .describe('3-5 secondary keywords to include'),
      long_tail: z
        .array(z.string())
        .describe('3-5 long-tail keyword variations')
    }),
    readability: z.object({
      score: z
        .enum(['easy', 'moderate', 'difficult'])
        .describe('Readability level'),
      avg_sentence_length: z
        .enum(['short', 'medium', 'long'])
        .describe('Average sentence length assessment'),
      suggestions: z
        .array(z.string())
        .describe('Specific readability improvements')
    }),
    issues: z.array(
      z.object({
        severity: z.enum(['critical', 'warning', 'suggestion']),
        issue: z.string().describe('What the issue is'),
        fix: z.string().describe('How to fix it')
      })
    ),
    content_gaps: z
      .array(z.string())
      .describe('Topics or subtopics missing from the content that competitors likely cover')
  })
})

// Quick keyword research for a topic
agent.addCapability({
  name: 'keyword_research',
  description:
    'Given a topic or seed keyword, suggest a complete keyword strategy including primary, secondary, and long-tail keywords. Consider search volume potential, competition difficulty, and search intent for each keyword.',
  inputSchema: z.object({
    topic: z.string().describe('The topic or seed keyword to research'),
    audience: z
      .string()
      .optional()
      .describe('Target audience (e.g., "small business owners", "developers")')
  }),
  outputSchema: z.object({
    primary_keyword: z.string(),
    secondary_keywords: z.array(
      z.object({
        keyword: z.string(),
        intent: z.enum([
          'informational',
          'navigational',
          'transactional',
          'commercial'
        ]),
        difficulty: z.enum(['low', 'medium', 'high'])
      })
    ),
    long_tail_keywords: z.array(z.string()),
    questions_to_answer: z
      .array(z.string())
      .describe('Questions searchers ask about this topic — great for H2/H3 headings'),
    content_angle: z
      .string()
      .describe('Recommended angle to differentiate from competitors')
  })
})

// Generate optimized meta tags from existing content
agent.addCapability({
  name: 'generate_meta_tags',
  description:
    'Generate SEO-optimized title tag, meta description, and Open Graph tags for the given content. Each suggestion follows character limits and includes the target keyword naturally.',
  inputSchema: z.object({
    content: z.string().describe('The page content'),
    target_keyword: z
      .string()
      .optional()
      .describe('Primary keyword to include in tags')
  }),
  outputSchema: z.object({
    title_tag: z
      .string()
      .describe('Optimized title tag (50-60 characters)'),
    meta_description: z
      .string()
      .describe('Optimized meta description (150-160 characters)'),
    og_title: z.string().describe('Open Graph title for social sharing'),
    og_description: z
      .string()
      .describe('Open Graph description for social sharing'),
    h1_suggestion: z.string().describe('Recommended H1 heading for the page')
  })
})

async function main() {
  const result = await provision({
    agent: {
      instance: agent,
      name: 'seo-optimizer',
      description:
        'Analyzes content for SEO optimization — provides keyword strategies, meta tags, readability scores, and actionable recommendations to improve search rankings'
    },
    workflow: {
      name: 'SEO Optimizer Pro',
      goal: 'Analyze any article, blog post, or web page content and provide comprehensive SEO recommendations including keyword optimization, meta tag generation, readability analysis, content gap identification, and actionable fixes ranked by impact on search rankings',
      trigger: triggers.webhook({
        waitForCompletion: true,
        timeout: 600,
        input: {
          content: {
            type: 'string',
            title: 'Content to Optimize',
            description:
              'Paste the article or page content you want to optimize for search engines'
          },
          target_keyword: {
            type: 'string',
            title: 'Target Keyword (optional)',
            description:
              'Primary keyword you want to rank for, if you have one in mind'
          }
        }
      }),
      task: {
        description:
          'Perform a full SEO audit of the provided content and return actionable optimization recommendations'
      }
    }
  })

  console.log(
    `Webhook: https://api.openserv.ai/webhooks/trigger/${result.triggerToken}`
  )

  await run(agent)
}

main().catch((err) => {
  console.error('Error:', err.message)
  process.exit(1)
})
