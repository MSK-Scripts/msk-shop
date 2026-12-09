'use client'

import { useMemo, useState, type FormEvent, type ReactNode } from 'react'

import { DataTable, type DataColumn } from '@/components/dashboard/DataTable'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { FormField } from '@/components/dashboard/FormField'
import { StatusBadge, type StatusTone } from '@/components/dashboard/StatusBadge'
import { Check, CircleNotch, Copy, EyeClosed, FloppyDisk, Globe, Info, PencilSimple } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { RadioCard } from '@/components/ui/RadioCard'
import { Select } from '@/components/ui/Select'
import { API_KEY_FILTERS, TIER_DURATIONS, matchesFilter, type AccessState, type ApiKeyFilter, type BillingState, type TierDuration } from '@/lib/apiKeyInsights'
import { formatBytes, formatDate, formatDateTime, formatNumber, isoDate } from '@/lib/format'
import { fillCopy, type AdminCopy, type Lang } from '@/lib/i18n'
import { KEY_ORIGINS, type KeyOrigin } from '@/lib/keyClassification'
import type { Tier } from '@/lib/tiers'
import { useAdminResource } from '@/lib/useAdminResource'
import { ADMIN_URL, updateApiKey } from './adminRequests'
import { AreaHeader, AreaLoad, FilterChips, NoneText, Pager, RevealValue, pageOf, useAdminCopy, useFlash } from './adminUi'

/** A ticket bot server as `/api/admin/api-keys` sends it: the key shortened. */
export interface ApiKeyRow {
  guildId: string
  guildName: string | null
  apiKey: string
  tier: Tier
  customDomain: string | null
  domainStatus: 'none' | 'pending_dns' | 'active'
  isHosted: boolean
  active: boolean
  createdAt: string
  expiresAt: string | null
  statsExcluded: boolean
  keyOrigin: KeyOrigin
  billing: BillingState
  access: AccessState
  accessGraceEnds: string | null
  /** Transcripts stored now; they expire with the tier's retention. */
  transcriptCount: number
  lastTranscriptAt: string | null
}

/** One key in detail, as `/api/admin/api-keys/<guildId>` sends it. No Stripe ids. */
export interface ApiKeyDetail {
  ownerId: string | null
  dpaAcceptedAt: string | null
  accessCheckedAt: string | null
  storage: { transcripts: number; transcriptBytes: number; attachments: number; attachmentBytes: number }
  hosting: {
    dashboardHost: string | null
    dashboardDomain: string | null
    dashboardDomainStatus: 'none' | 'pending_dns' | 'active'
    botPort: number | null
    job: {
      status: 'running' | 'failed' | 'done'
      step: string
      error: string | null
      log: string | null
      startedAt: string
      updatedAt: string
    } | null
  } | null
}

const TIERS: Tier[] = ['basic', 'premium', 'premium_plus', 'business']
const TIER_TONE: Record<Tier, StatusTone> = { basic: 'neutral', premium: 'info', premium_plus: 'success', business: 'success' }
const ORIGIN_TONE: Record<KeyOrigin, StatusTone> = { normal: 'neutral', giveaway: 'warning', sponsored: 'info' }
const JOB_TONE: Record<'running' | 'failed' | 'done', StatusTone> = { running: 'info', failed: 'danger', done: 'success' }

/** The line under the tier: how the key is paid for, and until when. */
function BillingLine({ row, c, lang }: { row: ApiKeyRow; c: AdminCopy; lang: Lang }) {
  const until = formatDate(row.expiresAt, lang)
  const b = c.apikeys.billing
  switch (row.billing) {
    case 'free':     return null
    case 'past_due': return <StatusBadge tone="danger">{b.past_due}</StatusBadge>
    case 'trial':    return <span className="text-small text-[var(--color-muted-foreground)]">{until ? fillCopy(b.trial, { date: until }) : b.trial_open}</span>
    case 'paid':     return <span className="text-small text-[var(--color-muted-foreground)]">{until ? fillCopy(b.paid, { date: until }) : b.paid_open}</span>
    case 'manual':   return <span className="text-small text-[var(--color-muted-foreground)]">{until ? fillCopy(b.manual_until, { date: until }) : b.manual}</span>
  }
}

/** The key: shortened, revealed on request with an audit entry, then copyable. */
function ApiKeyCell({ row, c }: { row: ApiKeyRow; c: AdminCopy }) {
  const [full, setFull] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  async function copy() {
    if (!full) return
    try {
      await navigator.clipboard.writeText(full)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* the value stays selectable text */ }
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <RevealValue kind="apikey" id={row.guildId} field="apiKey" masked={row.apiKey} record={row.guildName ?? row.guildId} onRevealed={setFull} />
      {full && (
        <Button variant="ghost" size="sm" onClick={copy}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? c.common.copy.copied : c.common.copy.copy}
        </Button>
      )}
    </span>
  )
}

function apiKeyColumns(
  c: AdminCopy, lang: Lang, canChange: boolean,
  onEdit: (row: ApiKeyRow) => void, onDetails: (row: ApiKeyRow) => void,
): DataColumn<ApiKeyRow>[] {
  const columns: DataColumn<ApiKeyRow>[] = [
    {
      id: 'server', header: c.apikeys.col_server, className: 'min-w-[14rem]', sortValue: k => k.guildName ?? '',
      cell: k => (
        <div className="grid gap-1">
          <span className="font-semibold">{k.guildName ?? <span className="text-[var(--color-muted-foreground)]">{c.apikeys.unknown}</span>}</span>
          <span className="font-mono text-small text-[var(--color-muted-foreground)]">{k.guildId}</span>
          {(k.isHosted || !k.active || k.access !== 'ok') && (
            <span className="flex flex-wrap gap-1.5">
              {k.isHosted && <StatusBadge tone="info">{c.apikeys.hosted}</StatusBadge>}
              {!k.active && <StatusBadge tone="danger">{c.apikeys.inactive}</StatusBadge>}
              {k.access === 'grace' && (
                <StatusBadge tone="warning">{fillCopy(c.apikeys.access_grace, { date: formatDate(k.accessGraceEnds, lang) ?? '' })}</StatusBadge>
              )}
              {k.access === 'revoked' && <StatusBadge tone="danger">{c.apikeys.access_revoked}</StatusBadge>}
            </span>
          )}
        </div>
      ),
    },
    { id: 'key', header: c.apikeys.col_key, className: 'min-w-[15rem]', cell: k => <ApiKeyCell row={k} c={c} /> },
    {
      id: 'tier', header: c.apikeys.col_tier, nowrap: true, sortValue: k => TIERS.indexOf(k.tier),
      cell: k => (
        <div className="grid justify-items-start gap-1">
          <StatusBadge tone={TIER_TONE[k.tier]}>{c.apikeys.tiers[k.tier]}</StatusBadge>
          <BillingLine row={k} c={c} lang={lang} />
        </div>
      ),
    },
    {
      id: 'usage', header: c.apikeys.col_usage, nowrap: true, sortValue: k => Date.parse(k.lastTranscriptAt ?? '') || null,
      cell: k => (k.transcriptCount === 0
        ? <span className="text-[var(--color-muted-foreground)]">{c.apikeys.usage_none}</span>
        : (
          <div className="grid gap-0.5">
            <span className="tabular-nums">{formatNumber(k.transcriptCount, lang)}</span>
            <time dateTime={isoDate(k.lastTranscriptAt)} className="text-small text-[var(--color-muted-foreground)]">
              {fillCopy(c.apikeys.usage_last, { date: formatDate(k.lastTranscriptAt, lang) ?? '' })}
            </time>
          </div>
        )),
    },
    {
      id: 'stats', header: c.apikeys.col_stats, nowrap: true, sortValue: k => k.keyOrigin,
      cell: k => (
        <div className="grid gap-1">
          <StatusBadge tone={ORIGIN_TONE[k.keyOrigin]}>{c.apikeys.origins[k.keyOrigin].label}</StatusBadge>
          {k.statsExcluded && (
            <span className="inline-flex items-center gap-1 text-small text-[var(--color-muted-foreground)]">
              <EyeClosed className="h-4 w-4" />{c.apikeys.excluded}
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'domain', header: c.apikeys.col_domain, sortValue: k => k.customDomain,
      cell: k => (k.customDomain
        ? <span className="inline-flex items-center gap-1.5 font-mono text-small"><Globe className="h-4 w-4 text-[var(--color-primary)]" />{k.customDomain}</span>
        : k.domainStatus === 'pending_dns' ? <StatusBadge tone="warning">{c.apikeys.pending_dns}</StatusBadge> : <NoneText />),
    },
    {
      id: 'registered', header: c.apikeys.col_registered, nowrap: true, sortValue: k => Date.parse(k.createdAt) || null,
      cell: k => <time dateTime={isoDate(k.createdAt)} title={formatDateTime(k.createdAt, lang) ?? undefined}>{formatDate(k.createdAt, lang) ?? k.createdAt}</time>,
    },
  ]
  columns.push({
    id: 'actions', header: <span className="sr-only">{c.common.actions}</span>, nowrap: true,
    cell: k => (
      <span className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => onDetails(k)}><Info className="h-4 w-4" />{c.apikeys.details}</Button>
        {canChange && <Button variant="outline" size="sm" onClick={() => onEdit(k)}><PencilSimple className="h-4 w-4" />{c.apikeys.edit}</Button>}
      </span>
    ),
  })
  return columns
}

export function ApiKeysView({ keys, canChange, reload }: { keys: ApiKeyRow[]; canChange: boolean; reload: () => Promise<void> }) {
  const { c, lang } = useAdminCopy()
  const { flash, setFlash } = useFlash()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ApiKeyFilter>('all')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<ApiKeyRow | null>(null)
  const [viewing, setViewing] = useState<ApiKeyRow | null>(null)
  const columns = useMemo(() => apiKeyColumns(c, lang, canChange, setEditing, setViewing), [c, lang, canChange])

  const q = query.trim().toLowerCase()
  const rows = keys.filter(k => matchesFilter(k, filter) && (!q
    || k.guildId.includes(q) || (k.guildName ?? '').toLowerCase().includes(q) || (k.customDomain ?? '').toLowerCase().includes(q)
    || k.tier.includes(q) || c.apikeys.tiers[k.tier].toLowerCase().includes(q) || k.keyOrigin.includes(q)))
  const shown = pageOf(rows, page)
  // Counts per filter ignore the search, so a chip says how many keys it holds.
  const filterOptions = API_KEY_FILTERS.map(f => ({ value: f, label: c.apikeys.filters[f], count: keys.filter(k => matchesFilter(k, f)).length }))

  const empty = keys.length === 0
    ? <EmptyState kind="first-use" title={c.apikeys.empty_title}>{c.apikeys.empty_body}</EmptyState>
    : <EmptyState kind="no-results" title={c.apikeys.none_title} action={<Button variant="outline" onClick={() => { setQuery(''); setFilter('all') }}>{c.common.clear_search}</Button>}>{c.apikeys.none_body}</EmptyState>

  return (
    <div className="grid gap-[var(--app-gutter-y)]">
      {flash}
      <FilterChips
        name="api-key-filter"
        legend={c.apikeys.filter_label}
        lang={lang}
        value={filter}
        onChange={f => { setFilter(f); setPage(1) }}
        options={filterOptions}
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div role="search" className="w-full max-w-[28rem]">
          <FormField label={c.apikeys.search} hint={c.apikeys.search_hint}>
            {field => <Input {...field} type="search" value={query} onChange={e => { setQuery(e.target.value); setPage(1) }} />}
          </FormField>
        </div>
        <p aria-live="polite" className="tabular-nums text-[var(--color-muted-foreground)]">
          {fillCopy(c.apikeys.count, { count: formatNumber(rows.length, lang), total: formatNumber(keys.length, lang) })}
        </p>
      </div>
      <DataTable
        caption={c.apikeys.caption}
        captionHidden
        columns={columns}
        rows={shown.rows}
        rowKey={k => k.guildId}
        empty={empty}
        footer={<Pager page={shown.page} pages={shown.pages} onPage={setPage} />}
      />
      {editing && (
        <EditApiKeyDialog
          row={editing}
          onClose={() => setEditing(null)}
          onDone={async warning => {
            const name = editing.guildName ?? editing.guildId
            setEditing(null)
            setFlash(warning ? { tone: 'warning', text: warning } : { tone: 'success', text: fillCopy(c.apikeys.done, { name }) })
            await reload()
          }}
        />
      )}
      {viewing && <ApiKeyDetailsDialog row={viewing} onClose={() => setViewing(null)} />}
    </div>
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5 @md:grid-cols-[11rem_minmax(0,1fr)] @md:gap-4">
      <dt className="font-semibold">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}

/** Everything the table leaves out about one key, loaded when it opens. */
function ApiKeyDetailsDialog({ row, onClose }: { row: ApiKeyRow; onClose: () => void }) {
  const { c, lang } = useAdminCopy()
  const d = c.apikeys
  const { data, error, reload } = useAdminResource<ApiKeyDetail>(`${ADMIN_URL.apiKeys}/${encodeURIComponent(row.guildId)}`, 'detail', d.details_failed)
  const date = (value: string | null) => formatDateTime(value, lang) ?? ''

  return (
    <Dialog
      open
      onClose={onClose}
      title={fillCopy(d.details_title, { name: row.guildName ?? row.guildId })}
      className="w-[min(100%_-_2rem,44rem)]"
      body={(
        <AreaLoad data={data} error={error} retry={reload}>
          {detail => {
            const s = detail.storage
            const h = detail.hosting
            const dashboard = h?.dashboardDomain && h.dashboardDomainStatus === 'active' ? h.dashboardDomain : h?.dashboardHost ?? null
            return (
              <dl className="@container grid gap-4">
                <DetailRow label={d.d_owner}>
                  {detail.ownerId
                    ? <span className="grid gap-0.5"><span className="font-mono">{detail.ownerId}</span><span className="text-small text-[var(--color-muted-foreground)]">{d.d_owner_hint}</span></span>
                    : <NoneText />}
                </DetailRow>
                <DetailRow label={d.d_access}>
                  {row.access === 'grace' && <StatusBadge tone="warning">{fillCopy(d.access_grace, { date: formatDate(row.accessGraceEnds, lang) ?? '' })}</StatusBadge>}
                  {row.access === 'revoked' && <StatusBadge tone="danger">{d.access_revoked}</StatusBadge>}
                  {row.access === 'ok' && (detail.accessCheckedAt ? fillCopy(d.d_access_ok, { date: date(detail.accessCheckedAt) }) : d.d_access_never)}
                </DetailRow>
                <DetailRow label={d.d_dpa}>
                  {detail.dpaAcceptedAt ? fillCopy(d.d_dpa_on, { date: date(detail.dpaAcceptedAt) }) : <span className="text-[var(--color-muted-foreground)]">{d.d_dpa_none}</span>}
                </DetailRow>
                <DetailRow label={d.d_registered}>{date(row.createdAt)}</DetailRow>
                <DetailRow label={d.d_expires}>{row.expiresAt ? date(row.expiresAt) : d.d_expires_none}</DetailRow>
                <DetailRow label={d.d_storage}>
                  <span className="grid gap-0.5">
                    <span>{fillCopy(d.d_transcripts, { count: formatNumber(s.transcripts, lang), size: formatBytes(s.transcriptBytes, lang) })}</span>
                    <span>{fillCopy(d.d_attachments, { count: formatNumber(s.attachments, lang), size: formatBytes(s.attachmentBytes, lang) })}</span>
                    <span className="text-small text-[var(--color-muted-foreground)]">{fillCopy(d.d_total, { size: formatBytes(s.transcriptBytes + s.attachmentBytes, lang) })}</span>
                  </span>
                </DetailRow>
                {h && (
                  <>
                    <DetailRow label={d.d_dashboard}>
                      {dashboard ? <span className="font-mono text-small">{dashboard}</span> : <NoneText />}
                      {h.dashboardDomain && h.dashboardDomainStatus === 'pending_dns' && (
                        <span className="block text-small text-[var(--color-muted-foreground)]">{fillCopy(d.d_domain_pending, { domain: h.dashboardDomain })}</span>
                      )}
                    </DetailRow>
                    <DetailRow label={d.d_port}>{h.botPort ?? <NoneText />}</DetailRow>
                    <DetailRow label={d.d_job}>
                      {h.job ? (
                        <span className="grid justify-items-start gap-2">
                          <StatusBadge tone={JOB_TONE[h.job.status]}>{d.job_status[h.job.status]}</StatusBadge>
                          <span className="text-small text-[var(--color-muted-foreground)]">
                            {fillCopy(d.d_job_state, { status: d.job_status[h.job.status], step: h.job.step, date: date(h.job.updatedAt) })}
                          </span>
                          {h.job.error && <span><span className="font-semibold">{d.d_job_error}: </span>{h.job.error}</span>}
                          {h.job.log && (
                            <pre className="max-h-64 w-full overflow-auto whitespace-pre-wrap break-all rounded-md bg-[var(--color-muted)] p-3 font-mono text-small">{h.job.log}</pre>
                          )}
                        </span>
                      ) : <NoneText />}
                    </DetailRow>
                  </>
                )}
              </dl>
            )
          }}
        </AreaLoad>
      )}
    >
      <Button variant="outline" onClick={onClose}>{d.close}</Button>
    </Dialog>
  )
}

type DurationChoice = TierDuration | 'keep'

function EditApiKeyDialog({ row, onClose, onDone }: { row: ApiKeyRow; onClose: () => void; onDone: (warning: string | null) => Promise<void> }) {
  const { c, lang } = useAdminCopy()
  // Stripe owns the end date of a key with a subscription.
  const hasSubscription = row.billing === 'trial' || row.billing === 'paid' || row.billing === 'past_due'
  // A key that already runs out keeps that date unless someone picks another;
  // otherwise saving an unrelated change would silently make it permanent.
  const currentEnd = !hasSubscription && row.tier !== 'basic' ? formatDate(row.expiresAt, lang) : null
  const initialDuration: DurationChoice = currentEnd ? 'keep' : 'permanent'
  const [tier, setTier] = useState<Tier>(row.tier)
  const [duration, setDuration] = useState<DurationChoice>(initialDuration)
  const [excluded, setExcluded] = useState(row.statsExcluded)
  const [origin, setOrigin] = useState<KeyOrigin>(row.keyOrigin)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const durationApplies = tier !== 'basic' && !hasSubscription
  const durationChanged = durationApplies && duration !== 'keep' && (duration !== initialDuration || tier !== row.tier)
  const dirty = tier !== row.tier || excluded !== row.statsExcluded || origin !== row.keyOrigin || durationChanged

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!dirty) { onClose(); return }
    setBusy(true)
    setFailure(null)
    try {
      const result = await updateApiKey(row.guildId, {
        tier, statsExcluded: excluded, keyOrigin: origin,
        duration: durationChanged ? duration : undefined,
      }, c.apikeys.failed)
      await onDone(typeof result.warning === 'string' ? result.warning : null)
    } catch (err) {
      setFailure(err instanceof Error ? err.message : c.apikeys.failed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      onClose={() => { if (!busy) onClose() }}
      title={fillCopy(c.apikeys.edit_title, { name: row.guildName ?? row.guildId })}
      className="w-[min(100%_-_2rem,36rem)]"
      body={(
        <form id="edit-api-key" onSubmit={submit} className="grid gap-5">
          <fieldset className="grid gap-2" aria-describedby="api-key-tier-hint">
            <legend className="mb-1 font-semibold">{c.apikeys.f_tier}</legend>
            {TIERS.map(t => (
              <RadioCard key={t} name="api-key-tier" value={t} checked={tier === t} onChange={() => setTier(t)}>
                <span className="flex items-center justify-between gap-3 font-semibold">
                  {c.apikeys.tiers[t]}
                  {row.tier === t && <span className="text-small font-normal text-[var(--color-muted-foreground)]">{c.apikeys.current}</span>}
                </span>
              </RadioCard>
            ))}
            <p id="api-key-tier-hint" className="text-small text-[var(--color-muted-foreground)]">{c.apikeys.tier_hint}</p>
          </fieldset>
          {durationApplies && (
            <FormField label={c.apikeys.f_duration} hint={c.apikeys.duration_hint}>
              {field => (
                <Select
                  {...field}
                  value={String(duration)}
                  onChange={e => setDuration(e.target.value === 'keep' || e.target.value === 'permanent' ? e.target.value : Number(e.target.value) as TierDuration)}
                >
                  {currentEnd && <option value="keep">{fillCopy(c.apikeys.duration_keep, { date: currentEnd })}</option>}
                  {TIER_DURATIONS.map(d => <option key={d} value={String(d)}>{c.apikeys.durations[d]}</option>)}
                </Select>
              )}
            </FormField>
          )}
          {tier !== 'basic' && hasSubscription && (
            <p className="text-small text-[var(--color-muted-foreground)]">{c.apikeys.duration_stripe}</p>
          )}
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <input type="checkbox" checked={excluded} onChange={e => setExcluded(e.target.checked)} aria-describedby="api-key-exclude-hint" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
            <span className="grid gap-0.5">
              <span className="font-semibold">{c.apikeys.f_exclude}</span>
              <span id="api-key-exclude-hint" className="text-small text-[var(--color-muted-foreground)]">{c.apikeys.f_exclude_hint}</span>
            </span>
          </label>
          <fieldset className="grid gap-2" aria-describedby="api-key-origin-hint">
            <legend className="mb-1 font-semibold">{c.apikeys.f_origin}</legend>
            {KEY_ORIGINS.map(o => (
              <RadioCard key={o} name="api-key-origin" value={o} checked={origin === o} onChange={() => setOrigin(o)}>
                <span className="font-semibold">{c.apikeys.origins[o].label}</span>
                <span className="text-small text-[var(--color-muted-foreground)]">{c.apikeys.origins[o].description}</span>
              </RadioCard>
            ))}
            <p id="api-key-origin-hint" className="text-small text-[var(--color-muted-foreground)]">{c.apikeys.f_origin_hint}</p>
          </fieldset>
          {failure && <p role="alert" className="font-semibold text-[var(--color-danger)]">{failure}</p>}
        </form>
      )}
    >
      <Button variant="outline" onClick={onClose} disabled={busy}>{c.common.cancel}</Button>
      <Button type="submit" form="edit-api-key" disabled={busy || !dirty} aria-busy={busy || undefined}>
        {busy ? <CircleNotch className="h-4 w-4 animate-spin" /> : <FloppyDisk className="h-4 w-4" />}
        {c.apikeys.save}
      </Button>
    </Dialog>
  )
}

export default function ApiKeysArea({ canChange }: { canChange: boolean }) {
  const { c } = useAdminCopy()
  const { data, error, reload } = useAdminResource<ApiKeyRow[]>(ADMIN_URL.apiKeys, 'keys', c.apikeys.load_failed)
  const description = <><p>{c.apikeys.lead}</p><p>{canChange ? c.apikeys.lead_change : c.apikeys.lead_view}</p></>
  return (
    <>
      <AreaHeader area="apikeys" description={description} />
      <AreaLoad data={data} error={error} retry={reload}>
        {keys => <ApiKeysView keys={keys} canChange={canChange} reload={reload} />}
      </AreaLoad>
    </>
  )
}
