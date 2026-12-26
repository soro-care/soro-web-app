import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { WellbeingAiService } from './wellbeing-ai.service';

describe('Wellbeing AI provider contracts', () => {
  const transaction = jest.fn();
  const db = { $transaction: transaction } as unknown as PrismaService;
  afterEach(() => jest.restoreAllMocks());
  beforeEach(() => transaction.mockReset().mockResolvedValue(undefined));
  function service(provider: string, approved = 'true') {
    return new WellbeingAiService(
      new ConfigService({
        AI_PROVIDER: provider,
        AI_MODEL: 'test-model',
        AI_HOSTED_DATA_APPROVED: approved,
        OPENAI_API_KEY: 'test-key',
        GEMINI_API_KEY: 'test-key',
        GEMINI_PAID_DATA_TERMS_CONFIRMED: 'true',
        GROQ_API_KEY: 'test-key',
        GROQ_ZERO_DATA_RETENTION_CONFIRMED: 'true',
        GROQ_FREE_PLAN_CONFIRMED: 'true',
      }),
      db,
    );
  }
  it('requires operator approval before hosted processing', async () => {
    const network = jest.spyOn(global, 'fetch');
    await expect(
      service('openai', 'false').respond('user', [{ role: 'user', content: 'A quiet day' }]),
    ).rejects.toThrow('not configured');
    expect(network).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });
  it('rejects a removed account before recreating a usage record or sending content', async () => {
    const upsert = jest.fn();
    transaction.mockImplementationOnce(async (callback: (tx: object) => Promise<void>) =>
      callback({
        $executeRaw: jest.fn().mockResolvedValue(0),
        user: { findUnique: jest.fn().mockResolvedValue(null) },
        aiUsage: { upsert },
      }),
    );
    const network = jest.spyOn(global, 'fetch');
    await expect(
      service('groq').respond('removed-user', [{ role: 'user', content: 'A reflection' }]),
    ).rejects.toThrow('Account no longer available');
    expect(upsert).not.toHaveBeenCalled();
    expect(network).not.toHaveBeenCalled();
  });
  it('uses bounded, non-stored OpenAI responses and extracts message text after reasoning', async () => {
    const network = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          output: [
            { type: 'reasoning' },
            { type: 'message', content: [{ type: 'output_text', text: 'A gentle next step.' }] },
          ],
        }),
      ),
    );
    expect(
      (
        await service('openai').respond('private-user-id', [
          { role: 'user', content: 'x'.repeat(10000) },
        ])
      ).content,
    ).toBe('A gentle next step.');
    const body = JSON.parse(String(network.mock.calls[0][1]?.body)) as {
      store: boolean;
      max_output_tokens: number;
      input: { content: string }[];
    };
    expect(body.store).toBe(false);
    expect(body.max_output_tokens).toBe(512);
    expect(body.input[0].content).toHaveLength(8000);
    expect(JSON.stringify(body)).not.toContain('private-user-id');
  });
  it('handles Gemini safety-blocked responses without exposing provider internals', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ candidates: [{ finishReason: 'SAFETY' }] })),
      );
    await expect(
      service('gemini').respond('user', [{ role: 'user', content: 'A quiet day' }]),
    ).rejects.toThrow('could not respond');
  });
  it('does not call a provider when the persisted budget is exhausted', async () => {
    transaction.mockRejectedValueOnce(new Error('Allowance reached'));
    const network = jest.spyOn(global, 'fetch');
    await expect(
      service('openai').respond('user', [{ role: 'user', content: 'A quiet day' }]),
    ).rejects.toThrow('Allowance reached');
    expect(network).not.toHaveBeenCalled();
  });
  it('uses Groq text inference with bounded output and no account identifiers', async () => {
    const network = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'What would feel manageable today?' } }],
        }),
      ),
    );
    const r = await service('groq').respond(
      'private-id',
      [{ role: 'user', content: 'A difficult afternoon' }],
      'listen',
      ['Walking helps me pause'],
    );
    expect(r.source).toBe('groq');
    expect(network.mock.calls[0][0]).toBe('https://api.groq.com/openai/v1/chat/completions');
    const body = JSON.parse(String(network.mock.calls[0][1]?.body)) as {
      max_completion_tokens: number;
      messages: { content: string }[];
      include_reasoning: boolean;
    };
    expect(body.max_completion_tokens).toBe(512);
    expect(body.include_reasoning).toBe(false);
    expect(JSON.stringify(body)).not.toContain('private-id');
    expect(body.messages[0].content).toContain('Listen and validate');
  });
  it('returns an honest rate-limit response and keeps urgent support independent of a provider', async () => {
    const network = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('{}', { status: 429 }));
    await expect(
      service('groq').respond('user', [{ role: 'user', content: 'A quiet day' }]),
    ).rejects.toThrow('shared free AI allowance');
    network.mockClear();
    expect(
      (await service('disabled').respond('user', [{ role: 'user', content: 'I wan die' }])).source,
    ).toBe('safety-guidance');
    expect(network).not.toHaveBeenCalled();
  });
});
