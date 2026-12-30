import { supabase } from './supabaseClient';
import { DobroEconomyEngine, EQUAL_DOBRO_MEASURE } from './nonProfitCovenant';

export type HelpCategory = 'PRAYER' | 'PRACTICAL_DEED' | 'COUNSEL';

export interface HelpRequest {
  readonly id: string;
  readonly authorId: string;
  readonly category: HelpCategory;
  readonly title: string;
  readonly description: string;
  readonly cityOrParish?: string;
  readonly status: 'OPEN' | 'IN_PROGRESS' | 'FULFILLED';
  readonly helperId?: string;
  readonly createdAt: string;
}

interface HelpRequestRow {
  id: string;
  author_id: string;
  category: string;
  title: string;
  description: string;
  city_or_parish: string | null;
  status: string;
  helper_id: string | null;
  created_at: string;
}

const CATEGORIES: HelpCategory[] = ['PRAYER', 'PRACTICAL_DEED', 'COUNSEL'];

const FORBIDDEN_COMMERCIAL_PATTERNS = [
  'переведите на карту',
  'номер карты',
  'криптовалюта',
  'кошелек',
  'продам',
  'куплю',
  'займ',
  'кредит',
];

function rowToRequest(row: HelpRequestRow): HelpRequest {
  return {
    id: row.id,
    authorId: row.author_id,
    category: (CATEGORIES as string[]).includes(row.category)
      ? (row.category as HelpCategory)
      : 'PRAYER',
    title: row.title,
    description: row.description,
    cityOrParish: row.city_or_parish ?? undefined,
    status: (['OPEN', 'IN_PROGRESS', 'FULFILLED'] as string[]).includes(row.status)
      ? (row.status as HelpRequest['status'])
      : 'OPEN',
    helperId: row.helper_id ?? undefined,
    createdAt: row.created_at,
  };
}

function validatePureIntent(title: string, description: string): void {
  const combinedText = `${title} ${description}`.toLowerCase();
  for (const pattern of FORBIDDEN_COMMERCIAL_PATTERNS) {
    if (combinedText.includes(pattern)) {
      throw new Error(
        'В приложении запрещены денежные сборы и коммерция. Помощь оказывается только молитвой, делом или словом.'
      );
    }
  }
}

export class MutualAidService {
  private dobroEngine: DobroEconomyEngine;

  constructor(accessKey: string) {
    this.dobroEngine = new DobroEconomyEngine(accessKey);
  }

  public async createRequest(params: {
    authorId: string;
    category: HelpCategory;
    title: string;
    description: string;
    cityOrParish?: string;
  }): Promise<HelpRequest> {
    validatePureIntent(params.title, params.description);

    const open = await this.listOpenRequests();
    const mine = open.filter((req) => req.authorId === params.authorId);
    if (mine.length >= EQUAL_DOBRO_MEASURE) {
      throw new Error(
        'У вас уже есть активная просьба о помощи. Завершите её, чтобы открыть новую (принцип равной меры).'
      );
    }

    const { data, error } = await supabase
      .from('help_requests')
      .insert({
        author_id: params.authorId,
        category: params.category,
        title: params.title.trim(),
        description: params.description.trim(),
        city_or_parish: params.cityOrParish?.trim() || null,
        status: 'OPEN',
      })
      .select()
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error('Не удалось опубликовать просьбу.');
    return rowToRequest(data as HelpRequestRow);
  }

  public async respondToRequest(requestId: string, helperId: string): Promise<HelpRequest> {
    const { data: current, error: fetchError } = await supabase
      .from('help_requests')
      .select()
      .eq('id', requestId)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);
    const row = current as HelpRequestRow | null;
    if (!row) throw new Error('Просьба о помощи не найдена.');
    if (row.status !== 'OPEN') {
      throw new Error('На эту просьбу уже откликнулся другой участник или она закрыта.');
    }
    if (row.author_id === helperId) {
      throw new Error('Нельзя откликнуться на собственную просьбу.');
    }

    this.dobroEngine.registerParticipant(helperId);

    const { data, error } = await supabase
      .from('help_requests')
      .update({ status: 'IN_PROGRESS', helper_id: helperId })
      .eq('id', requestId)
      .eq('status', 'OPEN')
      .select()
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error('На эту просьбу уже откликнулся другой участник или она закрыта.');
    return rowToRequest(data as HelpRequestRow);
  }

  public async confirmHelpFulfilled(
    requestId: string,
    authorId: string
  ): Promise<{ request: HelpRequest; dobroMessage: string; equalShare: number }> {
    const { data: current, error: fetchError } = await supabase
      .from('help_requests')
      .select()
      .eq('id', requestId)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);
    const row = current as HelpRequestRow | null;
    if (!row) throw new Error('Просьба не найдена.');
    if (row.author_id !== authorId) {
      throw new Error('Подтвердить выполнение помощи может только тот, кто о ней просил.');
    }
    if (row.status !== 'IN_PROGRESS' || !row.helper_id) {
      throw new Error('Невозможно закрыть просьбу: помощь ещё не принята в работу.');
    }

    const result = this.dobroEngine.recordActOfKindness(row.helper_id, row.author_id);

    const { data, error } = await supabase
      .from('help_requests')
      .update({ status: 'FULFILLED' })
      .eq('id', requestId)
      .select()
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error('Не удалось закрыть просьбу.');
    return {
      request: rowToRequest(data as HelpRequestRow),
      dobroMessage: result.status,
      equalShare: EQUAL_DOBRO_MEASURE,
    };
  }

  public async listOpenRequests(): Promise<readonly HelpRequest[]> {
    const { data, error } = await supabase
      .from('help_requests')
      .select()
      .neq('status', 'FULFILLED')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return ((data ?? []) as HelpRequestRow[]).map(rowToRequest);
  }

  public async listFulfilledByAuthor(authorId: string): Promise<readonly HelpRequest[]> {
    const { data, error } = await supabase
      .from('help_requests')
      .select()
      .eq('author_id', authorId)
      .eq('status', 'FULFILLED');

    if (error) throw new Error(error.message);
    return ((data ?? []) as HelpRequestRow[]).map(rowToRequest);
  }
}
