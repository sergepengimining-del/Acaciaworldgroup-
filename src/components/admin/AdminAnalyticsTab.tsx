import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Download,
  Globe,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  Trash2,
  Users,
} from 'lucide-react';
import {
  AnalyticsCategory,
  AnalyticsEvent,
  CATEGORY_LABELS,
  DEVICE_LABELS,
  DeviceType,
  EVENT_TYPE_LABELS,
  PAGE_LABELS,
  clearAnalyticsEvents,
  fetchAnalyticsEvents,
} from '../../utils/analytics';
import { exportToCsv } from '../../utils/security';
import { useAcacia } from '../../context/AcaciaContext';
import { ConfirmModal } from '../ConfirmModal';

type PeriodFilter = 'today' | '7d' | '30d' | 'all';

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function getDayKey(iso: string): string {
  return iso.slice(0, 10);
}

function formatDayShort(dayKey: string): string {
  try {
    const [y, m, d] = dayKey.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return dayKey;
  }
}

export function AdminAnalyticsTab() {
  const { showToast, db } = useAcacia();
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodFilter>('7d');
  const [deviceFilter, setDeviceFilter] = useState<'all' | DeviceType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAnalyticsEvents(500);
      setEvents(list);
    } catch {
      showToast('Impossible de charger les statistiques pour le moment.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredEvents = useMemo(() => {
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const msPerDay = 86_400_000;

    return events.filter((evt) => {
      if (deviceFilter !== 'all' && evt.device !== deviceFilter) return false;
      if (period === 'today') {
        if (evt.createdAt.slice(0, 10) !== todayKey) return false;
      } else if (period === '7d') {
        if (now.getTime() - new Date(evt.createdAt).getTime() > 7 * msPerDay) return false;
      } else if (period === '30d') {
        if (now.getTime() - new Date(evt.createdAt).getTime() > 30 * msPerDay) return false;
      }
      return true;
    });
  }, [events, period, deviceFilter]);

  const stats = useMemo(() => {
    const pageViews = filteredEvents.filter((e) => e.type === 'page_view');
    const clicks = filteredEvents.filter((e) => e.type === 'click' || e.type === 'ad_click');
    const submissions = filteredEvents.filter(
      (e) => e.type === 'contact_submit' || e.type === 'investor_submit',
    );
    const uniqueVisitors = new Set(filteredEvents.map((e) => e.visitorId)).size;

    const pageMap = new Map<string, number>();
    for (const evt of pageViews) {
      pageMap.set(evt.page, (pageMap.get(evt.page) || 0) + 1);
    }
    const topPages = Array.from(pageMap.entries())
      .map(([page, count]) => ({
        page,
        label: PAGE_LABELS[page] || page,
        count,
        pct: pageViews.length > 0 ? Math.round((count / pageViews.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const clickMap = new Map<
      string,
      { label: string; category: AnalyticsCategory; count: number }
    >();
    for (const evt of clicks) {
      const key = `${evt.category}::${evt.label}`;
      const existing = clickMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        clickMap.set(key, { label: evt.label, category: evt.category, count: 1 });
      }
    }
    const topClicks = Array.from(clickMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const deviceMap: Record<DeviceType, number> = { mobile: 0, tablet: 0, desktop: 0 };
    for (const evt of filteredEvents) {
      deviceMap[evt.device] = (deviceMap[evt.device] || 0) + 1;
    }

    const refMap = new Map<string, number>();
    for (const evt of pageViews) {
      const src = evt.referrer || 'Accès direct';
      if (src === 'Navigation interne') continue;
      refMap.set(src, (refMap.get(src) || 0) + 1);
    }
    const topReferrers = Array.from(refMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const dailyMap = new Map<string, { views: number; clicks: number }>();
    const daysCount = period === 'today' ? 1 : period === '7d' ? 7 : 14;
    const today = new Date();
    for (let i = daysCount - 1; i >= 0; i -= 1) {
      const d = new Date(today.getTime() - i * 86_400_000);
      dailyMap.set(d.toISOString().slice(0, 10), { views: 0, clicks: 0 });
    }
    for (const evt of filteredEvents) {
      const key = getDayKey(evt.createdAt);
      const bucket = dailyMap.get(key);
      if (bucket) {
        if (evt.type === 'page_view') bucket.views += 1;
        else if (evt.type === 'click' || evt.type === 'ad_click') bucket.clicks += 1;
      }
    }
    const dailySeries = Array.from(dailyMap.entries()).map(([day, val]) => ({
      day,
      label: formatDayShort(day),
      ...val,
      total: val.views + val.clicks,
    }));
    const maxDaily = Math.max(1, ...dailySeries.map((d) => d.total));

    const categoryMap = new Map<AnalyticsCategory, number>();
    for (const evt of clicks) {
      categoryMap.set(evt.category, (categoryMap.get(evt.category) || 0) + 1);
    }
    const topCategories = Array.from(categoryMap.entries())
      .map(([category, count]) => ({
        category,
        label: CATEGORY_LABELS[category] || category,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      pageViewsCount: pageViews.length,
      clicksCount: clicks.length,
      submissionsCount: submissions.length,
      uniqueVisitors,
      topPages,
      topClicks,
      deviceMap,
      topReferrers,
      dailySeries,
      maxDaily,
      topCategories,
    };
  }, [filteredEvents, period]);

  const recentEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return filteredEvents
      .filter((e) => {
        if (!q) return true;
        return (
          e.label.toLowerCase().includes(q) ||
          (PAGE_LABELS[e.page] || e.page).toLowerCase().includes(q) ||
          CATEGORY_LABELS[e.category].toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [filteredEvents, searchQuery]);

  const handleExportCsv = () => {
    exportToCsv(
      `acacia-analyse-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Action', 'Catégorie', 'Page', 'Élément', 'Appareil', 'Origine', 'Cible'],
      filteredEvents.map((e) => [
        formatDateTime(e.createdAt),
        EVENT_TYPE_LABELS[e.type] || e.type,
        CATEGORY_LABELS[e.category] || e.category,
        PAGE_LABELS[e.page] || e.page,
        e.label,
        DEVICE_LABELS[e.device] || e.device,
        e.referrer || 'Accès direct',
        e.target || '',
      ]),
    );
    showToast('Export CSV généré.');
  };

  const handleClearAll = async () => {
    try {
      await clearAnalyticsEvents(events.map((e) => e.id));
      setEvents([]);
      setConfirmClear(false);
      showToast('Historique d’analyse vidé.', 'info');
    } catch {
      showToast('Impossible de supprimer l’historique.', 'error');
    }
  };

  const totalDevices = Math.max(
    1,
    stats.deviceMap.mobile + stats.deviceMap.tablet + stats.deviceMap.desktop,
  );

  const totalAdViews = db.ads.reduce((acc, a) => acc + (a.views || 0), 0);
  const totalAdClicks = db.ads.reduce((acc, a) => acc + (a.clicks || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-navy-900">
            Analyse des visites &amp; clics
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Suivez anonymement les pages consultées, les boutons cliqués et les appareils des visiteurs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredEvents.length === 0}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          {events.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Vider</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'today', label: 'Aujourd’hui' },
              { id: '7d', label: '7 jours' },
              { id: '30d', label: '30 jours' },
              { id: 'all', label: 'Tout' },
            ] as { id: PeriodFilter; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`min-h-[34px] px-3.5 text-xs font-semibold rounded-md transition-colors ${
                period === opt.id
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Tous appareils' },
              { id: 'mobile', label: 'Mobile' },
              { id: 'desktop', label: 'Ordinateur' },
              { id: 'tablet', label: 'Tablette' },
            ] as { id: 'all' | DeviceType; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDeviceFilter(opt.id)}
              className={`min-h-[34px] px-3 text-xs font-medium rounded-md border transition-colors ${
                deviceFilter === opt.id
                  ? 'bg-royal-50 border-royal-500 text-royal-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Pages vues',
            value: stats.pageViewsCount,
            sub: 'Navigation publique',
            icon: Activity,
          },
          {
            label: 'Visiteurs uniques',
            value: stats.uniqueVisitors,
            sub: 'Identifiants anonymes',
            icon: Users,
          },
          {
            label: 'Clics enregistrés',
            value: stats.clicksCount,
            sub: `Pubs : ${totalAdClicks} clic(s) / ${totalAdViews} vue(s)`,
            icon: MousePointerClick,
          },
          {
            label: 'Formulaires envoyés',
            value: stats.submissionsCount,
            sub: 'Contact & Investisseurs',
            icon: Globe,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                <Icon className="w-4 h-4 text-royal-600 shrink-0" />
              </div>
              <p className="font-mono text-3xl font-semibold text-navy-900 tabular-nums">
                {kpi.value}
              </p>
              <p className="text-[11px] text-slate-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Empty state */}
      {!loading && filteredEvents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <MousePointerClick className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-navy-900">
            Aucune interaction enregistrée sur cette période
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Dès que des visiteurs consultent les pages publiques ou cliquent sur vos boutons (WhatsApp, Services, Contact, Publicités), les statistiques apparaîtront automatiquement ici.
          </p>
        </div>
      ) : (
        <>
          {/* Daily Activity Chart */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-navy-900">Évolution quotidienne</h3>
              <div className="flex items-center gap-4 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-royal-600 inline-block" />
                  Pages vues
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-acacia-600 inline-block" />
                  Clics
                </span>
              </div>
            </div>
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[420px] grid gap-2 items-end h-44 pt-4" style={{ gridTemplateColumns: `repeat(${stats.dailySeries.length}, minmax(0, 1fr))` }}>
                {stats.dailySeries.map((point) => {
                  const viewsHeight = Math.round((point.views / stats.maxDaily) * 100);
                  const clicksHeight = Math.round((point.clicks / stats.maxDaily) * 100);
                  return (
                    <div key={point.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                        {point.total > 0 ? point.total : ''}
                      </span>
                      <div className="w-full max-w-[34px] flex-1 flex flex-col justify-end rounded-t-sm overflow-hidden bg-slate-100">
                        {point.clicks > 0 && (
                          <div
                            title={`${point.label} : ${point.clicks} clic(s)`}
                            className="w-full bg-acacia-600 transition-all"
                            style={{ height: `${Math.max(4, clicksHeight)}%` }}
                          />
                        )}
                        {point.views > 0 && (
                          <div
                            title={`${point.label} : ${point.views} page(s) vue(s)`}
                            className="w-full bg-royal-600 transition-all"
                            style={{ height: `${Math.max(4, viewsHeight)}%` }}
                          />
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 whitespace-nowrap">
                        {point.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Top Pages & Top Clicks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-navy-900">Pages les plus consultées</h3>
              {stats.topPages.length === 0 ? (
                <p className="text-xs text-slate-500">Aucune page vue sur cette période.</p>
              ) : (
                <div className="space-y-3">
                  {stats.topPages.map((row) => (
                    <div key={row.page} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-navy-900 truncate">{row.label}</span>
                        <span className="font-mono text-slate-600 tabular-nums shrink-0">
                          {row.count} ({row.pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-royal-600 rounded-full"
                          style={{ width: `${Math.max(3, row.pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-navy-900">Boutons &amp; liens les plus cliqués</h3>
              {stats.topClicks.length === 0 ? (
                <p className="text-xs text-slate-500">Aucun clic enregistré sur cette période.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {stats.topClicks.map((row) => (
                    <div
                      key={`${row.category}-${row.label}`}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-navy-900 truncate">{row.label}</p>
                        <p className="text-[11px] text-slate-500">
                          {CATEGORY_LABELS[row.category]}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-acacia-700 bg-acacia-50 border border-acacia-200 px-2 py-0.5 rounded tabular-nums shrink-0">
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Devices, Categories & Referrers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-navy-900">Appareils utilisés</h3>
              <div className="space-y-3">
                {(
                  [
                    { key: 'mobile', label: 'Mobile', icon: Smartphone },
                    { key: 'desktop', label: 'Ordinateur', icon: Monitor },
                    { key: 'tablet', label: 'Tablette', icon: Tablet },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const count = stats.deviceMap[item.key] || 0;
                  const pct = Math.round((count / totalDevices) * 100);
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                          <Icon className="w-3.5 h-3.5 text-slate-500" />
                          {item.label}
                        </span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-navy-800 rounded-full"
                          style={{ width: `${count > 0 ? Math.max(4, pct) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-navy-900">Types de clics</h3>
              {stats.topCategories.length === 0 ? (
                <p className="text-xs text-slate-500">Aucun clic sur cette période.</p>
              ) : (
                <div className="space-y-2.5">
                  {stats.topCategories.map((c) => (
                    <div
                      key={c.category}
                      className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 last:border-b-0"
                    >
                      <span className="font-medium text-slate-700">{c.label}</span>
                      <span className="font-mono font-semibold text-navy-900 tabular-nums">
                        {c.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-navy-900">Origine des visites</h3>
              {stats.topReferrers.length === 0 ? (
                <p className="text-xs text-slate-500">Aucune origine enregistrée.</p>
              ) : (
                <div className="space-y-2.5">
                  {stats.topReferrers.map((r) => (
                    <div
                      key={r.source}
                      className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 last:border-b-0 gap-2"
                    >
                      <span className="font-medium text-slate-700 truncate">{r.source}</span>
                      <span className="font-mono font-semibold text-navy-900 tabular-nums shrink-0">
                        {r.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Events Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-navy-900">
                Journal récent ({recentEvents.length})
              </h3>
              <label className="relative block sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrer par page ou bouton..."
                  className="w-full min-h-[38px] pl-9 pr-3 text-xs border border-slate-300 rounded-md focus:border-royal-600 outline-none"
                />
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-4">Date &amp; heure</th>
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5 pr-4">Page</th>
                    <th className="py-2.5 pr-4">Élément</th>
                    <th className="py-2.5">Appareil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recentEvents.map((evt) => (
                    <tr key={evt.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {formatDateTime(evt.createdAt)}
                      </td>
                      <td className="py-2.5 pr-4 text-navy-900 font-medium whitespace-nowrap">
                        {EVENT_TYPE_LABELS[evt.type]}
                        <span className="text-slate-400"> · {CATEGORY_LABELS[evt.category]}</span>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-700 whitespace-nowrap">
                        {PAGE_LABELS[evt.page] || evt.page}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-800 max-w-[260px] truncate" title={evt.label}>
                        {evt.label}
                      </td>
                      <td className="py-2.5 text-slate-600 whitespace-nowrap">
                        {DEVICE_LABELS[evt.device]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Les statistiques sont entièrement anonymes (aucun nom, email ou adresse IP n’est collecté dans l’outil d’analyse) et ne sont visibles que dans cet espace administrateur privé.
      </p>

      <ConfirmModal
        open={confirmClear}
        title="Vider l’historique d’analyse ?"
        description="Tous les événements de visites et de clics affichés (jusqu’à 500 entrées récentes) seront définitivement supprimés."
        confirmLabel="Supprimer"
        danger
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => void handleClearAll()}
      />
    </div>
  );
}
