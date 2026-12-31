'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Package,
  Search,
  Filter,
  X,
  Pencil,
  Trash2,
  AlertTriangle,
  AlertCircle,
  FileText,
  RefreshCw,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  QrCode,
  MapPin,
  Copy,
  Check,
  Download,
  SlidersHorizontal,
  Columns,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Building2,
  Scale,
  Calendar,
  User,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Plane,
  Anchor
} from 'lucide-react';
import Link from 'next/link';
import { generateInventoryReportXlsx } from '@/lib/excel-export';
import { useModal } from '@/app/components/ModalProvider';
import { isMasterUser } from '@/lib/auth';
import {
  formatCostaRicaDate,
  formatCostaRicaISO,
  extractCompanyAndClient,
  extractPackageTransportAndNote,
  PackageTransportType,
  InventoryHistoryEvent,
} from '@/lib/billing';

interface InventoryItem {
  id: string;
  client: string;
  company?: string;
  weight: string;
  status: string;
  date: string;
  createdAt: string;
  invoiceNumber?: string;
  invoiceId?: string;
  shelfCode?: string;
  transportType: PackageTransportType;
  note?: string;
}

type ColumnKey = 'client' | 'company' | 'weight' | 'invoice' | 'date' | 'status';

export default function BodegaInventario() {
  const { showAlert } = useModal();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [mounted, setMounted] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(50);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [originalTracking, setOriginalTracking] = useState<string>('');
  const [trackingJustification, setTrackingJustification] = useState('');

  const [deletingItem, setDeletingItem] = useState<InventoryItem | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  // Selección y acciones masivas (exclusivo Master)
  type BulkActionType = 'deliver' | 'return_warehouse' | 'change_transport' | 'change_company';
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleteReason, setBulkDeleteReason] = useState('');
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkDeleteProgress, setBulkDeleteProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0
  });
  const [bulkActionModal, setBulkActionModal] = useState<BulkActionType | null>(null);
  const [bulkTargetTransport, setBulkTargetTransport] = useState<PackageTransportType>('Aéreo');
  const [bulkTargetCompany, setBulkTargetCompany] = useState<string>('JRS CARGO');
  const [bulkActionRunning, setBulkActionRunning] = useState(false);
  const [bulkActionProgress, setBulkActionProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0
  });

  const [currentUser, setCurrentUser] = useState<{ username: string; role: string } | null>(null);
  const isMaster = isMasterUser(currentUser?.username);

  // Slide-over detail drawer state
  const [selectedDetailItem, setSelectedDetailItem] = useState<InventoryItem | null>(null);
  // Copy tracking feedback
  const [copiedTracking, setCopiedTracking] = useState<string | null>(null);
  // Secondary filters & column customization menus
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [showColumnFiltersRow, setShowColumnFiltersRow] = useState(false);
  const [showColumnsMenu, setShowColumnsMenu] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<Record<ColumnKey, boolean>>({
    client: true,
    company: true,
    weight: true,
    invoice: true,
    date: true,
    status: true
  });

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.authenticated) {
          setCurrentUser(data.user);
        }
      })
      .catch(console.error);
  }, []);

  // Close drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (viewingPhotos) return;
        if (editingItem) return;
        if (deletingItem) return;
        if (bulkDeleteOpen) return;
        if (bulkActionModal) return;
        if (selectedDetailItem) setSelectedDetailItem(null);
        setShowMoreFilters(false);
        setShowColumnsMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const [viewingPhotos, setViewingPhotos] = useState<{ id: string; photos: { id?: number | string; url: string }[] } | null>(null);
  const [loadingPhotosFor, setLoadingPhotosFor] = useState<string | null>(null);

  // Invoice mapping: tracking_number -> { invoice_number, invoice_id }
  const [invoiceMap, setInvoiceMap] = useState<Map<string, { number: string; id: string }>>(new Map());
  // Shelf mapping from JRS Cargo Mobile: tracking_number -> shelfCode
  const [shelfMap, setShelfMap] = useState<Map<string, string>>(new Map());

  const handleViewPhotos = async (trackingId: string) => {
    setLoadingPhotosFor(trackingId);
    try {
      const res = await fetch(`/api/tracking?number=${trackingId}`);
      if (res.ok) {
        const { rawData } = await res.json();
        const photos = rawData?.package?.fotos || [];
        setViewingPhotos({ id: trackingId, photos });
      } else {
        await showAlert('Aviso', 'Error al cargar fotos desde el API');
      }
    } catch {
      await showAlert('Aviso', 'Error de conexión al cargar fotos');
    } finally {
      setLoadingPhotosFor(null);
    }
  };

  const handleCopyTracking = (trackingId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(trackingId).catch(() => {});
    setCopiedTracking(trackingId);
    setTimeout(() => {
      setCopiedTracking(prev => (prev === trackingId ? null : prev));
    }, 1800);
  };

  const openEditModal = (item: InventoryItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingItem({ ...item });
    setOriginalTracking(item.id);
    setTrackingJustification('');
  };

  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [colTracking, setColTracking] = useState('');
  const [colClient, setColClient] = useState('');
  const [filterCompany, setFilterCompany] = useState('Todas');
  const [filterTransport, setFilterTransport] = useState<'Todos' | 'Aéreo' | 'Marítimo'>('Todos');
  const [filterWeight, setFilterWeight] = useState('Todos');
  const [filterInvoice, setFilterInvoice] = useState('Todas');
  const [colInvoiceSearch, setColInvoiceSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [filterDate, setFilterDate] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  type SortField = 'tracking' | 'client' | 'company' | 'weight' | 'invoice' | 'date' | 'status';
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'date' || field === 'weight' ? 'desc' : 'asc');
    }
  };

  const secondaryFilterCount =
    (filterWeight !== 'Todos' ? 1 : 0) +
    (colTracking.trim() !== '' ? 1 : 0) +
    (colClient.trim() !== '' ? 1 : 0) +
    (colInvoiceSearch.trim() !== '' ? 1 : 0);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    colTracking.trim() !== '' ||
    colClient.trim() !== '' ||
    filterCompany !== 'Todas' ||
    filterTransport !== 'Todos' ||
    filterWeight !== 'Todos' ||
    filterInvoice !== 'Todas' ||
    colInvoiceSearch.trim() !== '' ||
    filterStatus !== 'Todos' ||
    filterDate !== '';

  const clearAllFilters = () => {
    setSearchQuery('');
    setColTracking('');
    setColClient('');
    setFilterCompany('Todas');
    setFilterTransport('Todos');
    setFilterWeight('Todos');
    setFilterInvoice('Todas');
    setColInvoiceSearch('');
    setFilterStatus('Todos');
    setFilterDate('');
  };

  const getInvoiceForTracking = useCallback(
    (trackingId: string) => {
      if (!trackingId) return undefined;
      const clean = trackingId.trim().toUpperCase();
      const compact = clean.replace(/[\s-]+/g, '');
      const alnum = clean.replace(/[^A-Z0-9]/g, '');
      const direct = invoiceMap.get(clean) || invoiceMap.get(compact) || (alnum ? invoiceMap.get(alnum) : undefined);
      if (direct) return direct;

      const base = alnum || compact;
      const stripped = base.replace(/^420\d{5,12}(?=9\d{14,})/i, '').replace(/^420\d{5}/i, '');
      if (stripped && stripped !== base && stripped.length >= 8) {
        return invoiceMap.get(stripped);
      }
      return undefined;
    },
    [invoiceMap]
  );

  const loadInventory = useCallback(async () => {
    try {
      setIsRefreshing(true);
      // Fetch inventory, invoices mapping, and shelf state in a SINGLE parallel server query
      const res = await fetch('/api/inventory?includeMeta=true', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const rawItems = json.data || [];
        const rawInvoiceMap: Record<string, { number: string; id: string }> = json.invoiceMap || {};
        const rawShelfMap: Record<string, string> = json.shelfMap || {};

        const invLookup = (trackingId: string) => {
          if (!trackingId) return undefined;
          const clean = trackingId.trim().toUpperCase();
          if (rawInvoiceMap[clean]) return rawInvoiceMap[clean];
          const compact = clean.replace(/[\s-]+/g, '');
          if (rawInvoiceMap[compact]) return rawInvoiceMap[compact];
          const alnum = clean.replace(/[^A-Z0-9]/g, '');
          if (alnum && rawInvoiceMap[alnum]) return rawInvoiceMap[alnum];
          const base = alnum || compact;
          const stripped = base.replace(/^420\d{5,12}(?=9\d{14,})/i, '').replace(/^420\d{5}/i, '');
          if (stripped && rawInvoiceMap[stripped]) return rawInvoiceMap[stripped];
          return undefined;
        };

        const formatted: InventoryItem[] = rawItems
          .filter((item: { status: string }) => item.status !== 'Eliminado')
          .map((item: {
            id: string;
            client: string;
            weight: string;
            status: string;
            company?: string;
            created_at: string;
            history?: InventoryHistoryEvent[];
          }) => {
            let comp = item.company;
            if (!comp || comp === 'N/A' || comp === 'Independiente' || comp === 'OTRO') {
              const extracted = extractCompanyAndClient(item.client);
              comp = extracted.company || 'JRS CARGO';
            }
            const cleanId = (item.id || '').trim().toUpperCase();
            const inv = invLookup(cleanId);
            const shelf = rawShelfMap[cleanId] || rawShelfMap[cleanId.replace(/[\s-]+/g, '')] || '';
            const { transportType, note, description } = extractPackageTransportAndNote(item);

            return {
              id: item.id,
              client: item.client,
              company: comp,
              weight: item.weight,
              status: item.status,
              date: formatCostaRicaDate(item.created_at),
              createdAt: item.created_at,
              invoiceNumber: inv?.number || '',
              invoiceId: inv?.id || '',
              shelfCode: shelf,
              transportType,
              note: note || description || '',
            };
          });

        setInventory(formatted);
        setInvoiceMap(new Map(Object.entries(rawInvoiceMap)));
        setShelfMap(new Map(Object.entries(rawShelfMap)));
      }
    } catch (error) {
      console.error('Error fetching inventory', error);
    } finally {
      setIsRefreshing(false);
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    loadInventory();
  }, [loadInventory]);

  // Reset to page 1 whenever any filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    colTracking,
    colClient,
    filterCompany,
    filterTransport,
    filterWeight,
    filterInvoice,
    colInvoiceSearch,
    filterStatus,
    filterDate
  ]);

  const filteredInventory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qTrack = colTracking.trim().toLowerCase();
    const qClient = colClient.trim().toLowerCase();
    const qInvNum = colInvoiceSearch.trim().toLowerCase();

    const filtered = inventory.filter(item => {
      const invNumber = (item.invoiceNumber || '').toLowerCase();
      const hasInvoice = !!item.invoiceNumber;

      const matchesSearch =
        !q ||
        (item.id || '').toLowerCase().includes(q) ||
        (item.client || '').toLowerCase().includes(q) ||
        (item.company || '').toLowerCase().includes(q) ||
        (item.note || '').toLowerCase().includes(q) ||
        (item.transportType || '').toLowerCase().includes(q) ||
        invNumber.includes(q);

      const matchesColTracking = !qTrack || (item.id || '').toLowerCase().includes(qTrack);
      const matchesColClient = !qClient || (item.client || '').toLowerCase().includes(qClient);
      const matchesCompany = filterCompany === 'Todas' || item.company === filterCompany;
      const matchesTransport = filterTransport === 'Todos' || item.transportType === filterTransport;

      // Weight filter (in lbs)
      const numWeight = parseFloat(String(item.weight || '0')) || 0;
      const matchesWeight =
        filterWeight === 'Todos' ||
        (filterWeight === 'light' && numWeight > 0 && numWeight <= 5) ||
        (filterWeight === 'medium' && numWeight > 5 && numWeight <= 15) ||
        (filterWeight === 'heavy' && numWeight > 15);

      // Invoice filter
      const matchesInvoice =
        filterInvoice === 'Todas' ||
        (filterInvoice === 'Facturado' && hasInvoice) ||
        (filterInvoice === 'Sin Factura' && !hasInvoice);

      const matchesColInvoiceSearch = !qInvNum || invNumber.includes(qInvNum);

      const isDelivered = (item.status || '').toLowerCase().includes('entregad');
      const matchesStatus =
        filterStatus === 'Todos' ||
        (filterStatus === 'En Bodega' && !isDelivered) ||
        (filterStatus === 'Entregado' && isDelivered);

      // Compare YYYY-MM-DD
      const itemDateString = formatCostaRicaISO(item.createdAt);
      const matchesDate = !filterDate || itemDateString === filterDate;

      return (
        matchesSearch &&
        matchesColTracking &&
        matchesColClient &&
        matchesCompany &&
        matchesTransport &&
        matchesWeight &&
        matchesInvoice &&
        matchesColInvoiceSearch &&
        matchesStatus &&
        matchesDate
      );
    });

    return [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'tracking') {
        comparison = (a.id || '').localeCompare(b.id || '', 'es', { numeric: true });
      } else if (sortField === 'client') {
        comparison = (a.client || '').localeCompare(b.client || '', 'es', { sensitivity: 'base' });
      } else if (sortField === 'company') {
        comparison = (a.company || '').localeCompare(b.company || '', 'es', { sensitivity: 'base' });
      } else if (sortField === 'weight') {
        const wA = parseFloat(String(a.weight || '0')) || 0;
        const wB = parseFloat(String(b.weight || '0')) || 0;
        comparison = wA - wB;
      } else if (sortField === 'invoice') {
        const invA = a.invoiceNumber || '';
        const invB = b.invoiceNumber || '';
        if (invA && !invB) comparison = 1;
        else if (!invA && invB) comparison = -1;
        else comparison = invA.localeCompare(invB, 'es', { numeric: true });
      } else if (sortField === 'date') {
        const tA = new Date(a.createdAt || 0).getTime();
        const tB = new Date(b.createdAt || 0).getTime();
        comparison = tA - tB;
      } else if (sortField === 'status') {
        const sA = (a.status || '').toLowerCase().includes('entregad') ? 'Entregado' : 'En Bodega';
        const sB = (b.status || '').toLowerCase().includes('entregad') ? 'Entregado' : 'En Bodega';
        comparison = sA.localeCompare(sB, 'es');
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [
    inventory,
    searchQuery,
    colTracking,
    colClient,
    filterCompany,
    filterTransport,
    filterWeight,
    filterInvoice,
    colInvoiceSearch,
    filterStatus,
    filterDate,
    sortField,
    sortOrder
  ]);

  const totalPages = useMemo(() => {
    if (pageSize === 'all') return 1;
    return Math.max(1, Math.ceil(filteredInventory.length / Number(pageSize)));
  }, [filteredInventory.length, pageSize]);

  // Ensure currentPage doesn't exceed totalPages
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedInventory = useMemo(() => {
    if (pageSize === 'all') return filteredInventory;
    const size = Number(pageSize);
    const start = (currentPage - 1) * size;
    return filteredInventory.slice(start, start + size);
  }, [filteredInventory, currentPage, pageSize]);

  // Helpers de selección masiva (exclusivo Master)
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  useEffect(() => {
    if (selectedIds.length === 0) return;
    const validIds = new Set(inventory.map(item => item.id));
    setSelectedIds(prev => {
      const next = prev.filter(id => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [inventory, selectedIds.length]);

  const allPageSelected =
    paginatedInventory.length > 0 && paginatedInventory.every(item => selectedIdSet.has(item.id));

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]));
  };

  const toggleSelectPage = () => {
    const pageIds = paginatedInventory.map(item => item.id);
    if (allPageSelected) {
      const pageSet = new Set(pageIds);
      setSelectedIds(prev => prev.filter(id => !pageSet.has(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const selectAllFiltered = () => {
    setSelectedIds(filteredInventory.map(item => item.id));
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  const handleBulkDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMaster || selectedIds.length === 0 || !bulkDeleteReason.trim()) return;

    const idsToDelete = [...selectedIds];
    setBulkDeleting(true);
    setBulkDeleteProgress({ done: 0, total: idsToDelete.length });

    const succeeded: string[] = [];
    const failed: string[] = [];
    const chunkSize = 5;

    try {
      for (let i = 0; i < idsToDelete.length; i += chunkSize) {
        const chunk = idsToDelete.slice(i, i + chunkSize);
        const results = await Promise.all(
          chunk.map(async id => {
            try {
              const res = await fetch(`/api/inventory/${encodeURIComponent(id)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'Eliminado' })
              });
              return { id, ok: res.ok };
            } catch {
              return { id, ok: false };
            }
          })
        );

        for (let r = 0; r < results.length; r++) {
          if (results[r].ok) {
            succeeded.push(results[r].id);
          } else {
            failed.push(results[r].id);
          }
        }

        setBulkDeleteProgress({
          done: Math.min(i + chunk.length, idsToDelete.length),
          total: idsToDelete.length
        });
      }

      if (succeeded.length > 0) {
        const succeededSet = new Set(succeeded);
        setInventory(prev => prev.filter(item => !succeededSet.has(item.id)));
        if (selectedDetailItem && succeededSet.has(selectedDetailItem.id)) {
          setSelectedDetailItem(null);
        }
      }

      setSelectedIds(failed);
      setBulkDeleteOpen(false);
      setBulkDeleteReason('');

      if (failed.length === 0) {
        await showAlert(
          'Eliminación masiva completada',
          `Se eliminaron ${succeeded.length} ${succeeded.length === 1 ? 'paquete' : 'paquetes'} correctamente.`
        );
      } else {
        await showAlert(
          'Eliminación parcial',
          `Se eliminaron ${succeeded.length} paquetes y fallaron ${failed.length}. Los pendientes permanecen seleccionados para reintentar.`
        );
      }
    } finally {
      setBulkDeleting(false);
      setBulkDeleteProgress({ done: 0, total: 0 });
    }
  };

  const handleExportSelectedExcel = () => {
    const selectedItems = inventory.filter(item => selectedIdSet.has(item.id));
    if (selectedItems.length === 0) return;

    const rows = selectedItems.map((item, idx) => {
      const inv = item.invoiceNumber || 'Sin Factura';
      const shelf = item.shelfCode || '';
      const statusLabel = (item.status || '').toLowerCase().includes('entregad') ? 'Entregado' : 'En Bodega';
      return {
        index: idx + 1,
        tracking: item.id,
        client: item.client,
        company: item.company || 'JRS CARGO',
        weight: item.weight,
        invoice: inv,
        shelf: shelf,
        date: item.date,
        status: statusLabel
      };
    });

    generateInventoryReportXlsx(rows);
  };

  const handleBulkActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMaster || !bulkActionModal || selectedIds.length === 0) return;

    const action = bulkActionModal;
    const idsToUpdate = [...selectedIds];
    setBulkActionRunning(true);
    setBulkActionProgress({ done: 0, total: idsToUpdate.length });

    let payload: Record<string, unknown> = {};
    if (action === 'deliver') {
      payload = { status: 'Entregado' };
    } else if (action === 'return_warehouse') {
      payload = { status: 'En Bodega' };
    } else if (action === 'change_transport') {
      payload = { transportType: bulkTargetTransport };
    } else if (action === 'change_company') {
      payload = { company: bulkTargetCompany };
    }

    const succeeded: string[] = [];
    const failed: string[] = [];
    const chunkSize = 5;

    try {
      for (let i = 0; i < idsToUpdate.length; i += chunkSize) {
        const chunk = idsToUpdate.slice(i, i + chunkSize);
        const results = await Promise.all(
          chunk.map(async id => {
            try {
              const res = await fetch(`/api/inventory/${encodeURIComponent(id)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
              });
              return { id, ok: res.ok };
            } catch {
              return { id, ok: false };
            }
          })
        );

        for (let r = 0; r < results.length; r++) {
          if (results[r].ok) {
            succeeded.push(results[r].id);
          } else {
            failed.push(results[r].id);
          }
        }

        setBulkActionProgress({
          done: Math.min(i + chunk.length, idsToUpdate.length),
          total: idsToUpdate.length
        });
      }

      if (succeeded.length > 0) {
        const succeededSet = new Set(succeeded);
        const applyLocalUpdate = (item: InventoryItem): InventoryItem => {
          if (!succeededSet.has(item.id)) return item;
          if (action === 'deliver') return { ...item, status: 'Entregado' };
          if (action === 'return_warehouse') return { ...item, status: 'En Bodega' };
          if (action === 'change_transport') return { ...item, transportType: bulkTargetTransport };
          if (action === 'change_company') return { ...item, company: bulkTargetCompany };
          return item;
        };

        setInventory(prev => prev.map(applyLocalUpdate));
        if (selectedDetailItem && succeededSet.has(selectedDetailItem.id)) {
          setSelectedDetailItem(applyLocalUpdate(selectedDetailItem));
        }
      }

      setSelectedIds(failed);
      setBulkActionModal(null);

      const actionSuccessLabel =
        action === 'deliver'
          ? 'se marcaron como Entregados (salida)'
          : action === 'return_warehouse'
          ? 'se devolvieron a Bodega'
          : action === 'change_transport'
          ? `se actualizaron a vía ${bulkTargetTransport}`
          : `se asignaron a ${bulkTargetCompany}`;

      if (failed.length === 0) {
        await showAlert(
          'Acción masiva completada',
          `${succeeded.length} ${succeeded.length === 1 ? 'paquete' : 'paquetes'} ${actionSuccessLabel} correctamente.`
        );
      } else {
        await showAlert(
          'Actualización parcial',
          `${succeeded.length} paquetes ${actionSuccessLabel} y fallaron ${failed.length}. Los pendientes permanecen seleccionados para reintentar.`
        );
      }
    } finally {
      setBulkActionRunning(false);
      setBulkActionProgress({ done: 0, total: 0 });
    }
  };

  const activePackages = filteredInventory.filter(p => !(p.status || '').toLowerCase().includes('entregad')).length;
  const deliveredPackages = filteredInventory.filter(p => (p.status || '').toLowerCase().includes('entregad')).length;

  const handleExportExcel = () => {
    const rows = filteredInventory.map((item, idx) => {
      const inv = item.invoiceNumber || 'Sin Factura';
      const shelf = item.shelfCode || '';
      const statusLabel = (item.status || '').toLowerCase().includes('entregad') ? 'Entregado' : 'En Bodega';
      return {
        index: idx + 1,
        tracking: item.id,
        client: item.client,
        company: item.company || 'JRS CARGO',
        weight: item.weight,
        invoice: inv,
        shelf: shelf,
        date: item.date,
        status: statusLabel
      };
    });

    generateInventoryReportXlsx(rows);
  };

  const toggleColumn = (col: ColumnKey) => {
    setVisibleColumns(prev => ({ ...prev, [col]: !prev[col] }));
  };

  const weightFilterLabel: Record<string, string> = {
    light: 'Hasta 5 lbs',
    medium: '5 a 15 lbs',
    heavy: 'Más de 15 lbs'
  };

  if (!mounted) return null;

  return (
    <div className="w-full flex flex-col gap-3 lg:h-[calc(100vh-5.75rem)] lg:overflow-hidden">
      {/* 1. Encabezado compacto y elegante */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Inventario Local</h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-brand-blue/10 text-brand-blue border border-brand-blue/15">
              Bodega CR
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Gestión de paquetes físicos en la bodega de Costa Rica.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportExcel}
            disabled={filteredInventory.length === 0}
            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 shadow-sm inline-flex items-center gap-1.5 font-medium text-xs transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            title="Exportar inventario actual a Microsoft Excel (.xlsx)"
          >
            <Download size={13} className="text-emerald-600" />
            <span>Exportar Excel</span>
          </button>

          <button
            onClick={() => loadInventory()}
            disabled={isRefreshing}
            className="h-8 px-3 rounded-lg border border-brand-blue/20 bg-brand-blue hover:bg-[#0e354b] text-white shadow-sm inline-flex items-center gap-1.5 font-semibold text-xs transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            title="Actualizar inventario sin recargar la página"
          >
            <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? 'Actualizando...' : 'Actualizar'}</span>
          </button>
        </div>
      </div>

      {/* 2. Indicadores (3 tarjetas KPI compactas) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
        {/* KPI 1: Total de paquetes */}
        <button
          type="button"
          onClick={() => setFilterStatus('Todos')}
          className={`text-left bg-white rounded-xl px-3.5 py-2.5 border transition-all cursor-pointer flex items-center justify-between group ${
            filterStatus === 'Todos'
              ? 'border-brand-blue/40 ring-2 ring-brand-blue/10 shadow-sm'
              : 'border-slate-200/80 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
          }`}
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total de paquetes</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {filteredInventory.length}
              </span>
              {filteredInventory.length !== inventory.length && (
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">de {inventory.length}</span>
              )}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-brand-blue flex items-center justify-center shrink-0 group-hover:bg-brand-blue/10 transition-colors">
            <Package size={17} />
          </div>
        </button>

        {/* KPI 2: En bodega */}
        <button
          type="button"
          onClick={() => setFilterStatus(filterStatus === 'En Bodega' ? 'Todos' : 'En Bodega')}
          className={`text-left bg-white rounded-xl px-3.5 py-2.5 border transition-all cursor-pointer flex items-center justify-between group ${
            filterStatus === 'En Bodega'
              ? 'border-brand-blue ring-2 ring-brand-blue/15 shadow-sm'
              : 'border-slate-200/80 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-brand-yellow"></span>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">En bodega</p>
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-brand-blue tabular-nums">
                {activePackages}
              </span>
              <span className="text-[11px] font-semibold text-brand-blue/70">
                {filteredInventory.length > 0 ? `${Math.round((activePackages / filteredInventory.length) * 100)}%` : '0%'}
              </span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-brand-blue/10 text-brand-blue flex items-center justify-center shrink-0 group-hover:bg-brand-blue group-hover:text-white transition-colors">
            <Clock size={17} />
          </div>
        </button>

        {/* KPI 3: Entregados */}
        <button
          type="button"
          onClick={() => setFilterStatus(filterStatus === 'Entregado' ? 'Todos' : 'Entregado')}
          className={`text-left bg-white rounded-xl px-3.5 py-2.5 border transition-all cursor-pointer flex items-center justify-between group ${
            filterStatus === 'Entregado'
              ? 'border-emerald-600 ring-2 ring-emerald-500/15 shadow-sm'
              : 'border-slate-200/80 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Entregados</p>
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-emerald-700 tabular-nums">
                {deliveredPackages}
              </span>
              <span className="text-[11px] font-semibold text-emerald-600/80">
                {filteredInventory.length > 0 ? `${Math.round((deliveredPackages / filteredInventory.length) * 100)}%` : '0%'}
              </span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
            <CheckCircle2 size={17} />
          </div>
        </button>
      </div>

      {/* Contenedor Principal: Barra de filtros Pro + Tabla de inventario con scroll interno */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden flex-1 min-h-0 flex flex-col">
        {/* 3. Barra de filtros Pro de 2 filas bien espaciadas */}
        <div className="px-3.5 py-2.5 border-b border-slate-200/80 bg-gradient-to-b from-slate-50/90 to-white space-y-2 shrink-0">
          {/* Fila 1: Búsqueda amplia + Selector Segmentado de Vía + Herramientas */}
          <div className="flex flex-col lg:flex-row gap-2 items-stretch lg:items-center justify-between">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={15} />
              <input
                type="text"
                placeholder="Buscar por tracking, cliente, nota o número de factura..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-8 bg-white rounded-lg border border-slate-200/90 shadow-sm focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10 focus:outline-none text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Limpiar búsqueda"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Control segmentado Pro para Vía (Todas / Aéreo / Marítimo) */}
              <div className="inline-flex items-center bg-slate-100/90 p-0.5 rounded-lg border border-slate-200/80">
                {(
                  [
                    { id: 'Todos', label: 'Todas' },
                    { id: 'Aéreo', label: '✈️ Aéreo' },
                    { id: 'Marítimo', label: '🚢 Marítimo' },
                  ] as const
                ).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilterTransport(opt.id)}
                    className={`h-7 px-2.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      filterTransport === opt.id
                        ? 'bg-[#0B2737] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="h-5 w-px bg-slate-200 hidden sm:block" />

              <button
                type="button"
                onClick={() => {
                  setShowMoreFilters(prev => !prev);
                  setShowColumnsMenu(false);
                }}
                className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                  showMoreFilters || secondaryFilterCount > 0
                    ? 'bg-brand-blue text-white border-brand-blue'
                    : 'bg-white border-slate-200/90 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal size={13} />
                <span>Avanzado</span>
                {secondaryFilterCount > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      showMoreFilters || secondaryFilterCount > 0
                        ? 'bg-white/20 text-white'
                        : 'bg-brand-blue text-white'
                    }`}
                  >
                    {secondaryFilterCount}
                  </span>
                )}
              </button>

              {/* Selector de Columnas Visibles */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowColumnsMenu(prev => !prev);
                    setShowMoreFilters(false);
                  }}
                  className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                    showColumnsMenu
                      ? 'bg-slate-100 border-slate-300 text-slate-900'
                      : 'bg-white border-slate-200/90 text-slate-700 hover:bg-slate-50'
                  }`}
                  title="Personalizar columnas visibles"
                >
                  <Columns size={13} className="text-slate-500" />
                  <span className="hidden sm:inline">Columnas</span>
                </button>

                {showColumnsMenu && (
                  <div
                    className="absolute right-0 mt-1.5 w-52 bg-white rounded-xl border border-slate-200 shadow-lg p-2.5 z-30 space-y-1"
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Columnas de la tabla
                    </div>
                    {(
                      [
                        { key: 'client', label: 'Cliente' },
                        { key: 'company', label: 'Empresa' },
                        { key: 'weight', label: 'Peso' },
                        { key: 'invoice', label: 'Factura' },
                        { key: 'date', label: 'Fecha de Ingreso' },
                        { key: 'status', label: 'Estado Interno' }
                      ] as { key: ColumnKey; label: string }[]
                    ).map(col => (
                      <label
                        key={col.key}
                        className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50 text-xs text-slate-700 font-medium cursor-pointer"
                      >
                        <span>{col.label}</span>
                        <input
                          type="checkbox"
                          checked={visibleColumns[col.key]}
                          onChange={() => toggleColumn(col.key)}
                          className="rounded border-slate-300 text-brand-blue focus:ring-brand-blue"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="h-8 px-2.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/60 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  title="Restablecer todos los filtros"
                >
                  <X size={13} />
                  <span>Limpiar</span>
                </button>
              )}

              <span className="h-8 px-2.5 bg-slate-100/80 border border-slate-200/80 text-slate-700 text-xs font-bold rounded-lg inline-flex items-center tabular-nums">
                {filteredInventory.length} {filteredInventory.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>
          </div>

          {/* Fila 2: Barra de selectores limpios con etiquetas claras */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <div
              className={`h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs transition-colors ${
                filterCompany !== 'Todas'
                  ? 'border-brand-blue/40 bg-brand-blue/[0.04] text-brand-blue'
                  : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <Building2 size={12} className="text-slate-400 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-400">Empresa:</span>
              <select
                value={filterCompany}
                onChange={e => setFilterCompany(e.target.value)}
                className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer pr-1"
              >
                <option value="Todas">Todas</option>
                <option value="JRS CARGO">JRS CARGO</option>
                <option value="ATLANTIC IMPORTS">ATLANTIC IMPORTS</option>
                <option value="JR LOGISTICS">JR LOGISTICS</option>
                <option value="TRINITY BOX">TRINITY BOX</option>
              </select>
            </div>

            <div
              className={`h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs transition-colors ${
                filterStatus !== 'Todos'
                  ? 'border-brand-blue/40 bg-brand-blue/[0.04] text-brand-blue'
                  : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <Clock size={12} className="text-slate-400 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-400">Estado:</span>
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer pr-1"
              >
                <option value="Todos">Todos</option>
                <option value="En Bodega">En Bodega</option>
                <option value="Entregado">Entregados</option>
              </select>
            </div>

            <div
              className={`h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs transition-colors ${
                filterInvoice !== 'Todas'
                  ? 'border-brand-blue/40 bg-brand-blue/[0.04] text-brand-blue'
                  : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <FileText size={12} className="text-slate-400 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-400">Factura:</span>
              <select
                value={filterInvoice}
                onChange={e => setFilterInvoice(e.target.value)}
                className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer pr-1"
              >
                <option value="Todas">Todas</option>
                <option value="Facturado">Con Factura</option>
                <option value="Sin Factura">Sin Factura</option>
              </select>
            </div>

            <div
              className={`h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs transition-colors ${
                filterDate
                  ? 'border-brand-blue/40 bg-brand-blue/[0.04] text-brand-blue'
                  : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <Calendar size={12} className="text-slate-400 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-400">Fecha:</span>
              <input
                type="date"
                value={filterDate}
                onChange={e => setFilterDate(e.target.value)}
                className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer text-xs"
              />
              {filterDate && (
                <button
                  type="button"
                  onClick={() => setFilterDate('')}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Quitar fecha"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Panel expandible limpio: Filtros avanzados por campo */}
          {showMoreFilters && (
            <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-sm space-y-2.5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Filter size={12} className="text-brand-blue" />
                  Búsqueda avanzada por columna
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowColumnFiltersRow(prev => !prev)}
                    className={`h-7 px-2.5 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      showColumnFiltersRow
                        ? 'bg-brand-blue/10 text-brand-blue border-brand-blue/30'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>Filtros rápidos en cabeceras</span>
                    <span className={`w-1.5 h-1.5 rounded-full ${showColumnFiltersRow ? 'bg-brand-blue' : 'bg-slate-300'}`} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Rango de Peso
                  </label>
                  <select
                    value={filterWeight}
                    onChange={e => setFilterWeight(e.target.value)}
                    className="w-full h-8 px-2.5 bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-brand-blue transition-colors"
                  >
                    <option value="Todos">Todos los Pesos</option>
                    <option value="light">Liviano (Hasta 5 lbs)</option>
                    <option value="medium">Mediano (5 a 15 lbs)</option>
                    <option value="heavy">Pesado (Más de 15 lbs)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Tracking Exacto
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. 1Z999..."
                    value={colTracking}
                    onChange={e => setColTracking(e.target.value)}
                    className="w-full h-8 px-2.5 bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-brand-blue transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Nombre del Cliente
                  </label>
                  <input
                    type="text"
                    placeholder="Filtrar cliente..."
                    value={colClient}
                    onChange={e => setColClient(e.target.value)}
                    className="w-full h-8 px-2.5 bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-brand-blue transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    N.º de Factura
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. F-0372"
                    value={colInvoiceSearch}
                    onChange={e => setColInvoiceSearch(e.target.value)}
                    className="w-full h-8 px-2.5 bg-slate-50/70 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:border-brand-blue transition-colors"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Chips de filtros activos */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Activos:</span>

              {searchQuery.trim() !== '' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Búsqueda: &ldquo;{searchQuery}&rdquo;
                  <button type="button" onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {filterCompany !== 'Todas' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Empresa: {filterCompany}
                  <button type="button" onClick={() => setFilterCompany('Todas')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {filterTransport !== 'Todos' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Vía: {filterTransport}
                  <button type="button" onClick={() => setFilterTransport('Todos')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {filterStatus !== 'Todos' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Estado: {filterStatus}
                  <button type="button" onClick={() => setFilterStatus('Todos')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {filterInvoice !== 'Todas' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Facturación: {filterInvoice}
                  <button type="button" onClick={() => setFilterInvoice('Todas')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {filterDate !== '' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Fecha: {filterDate}
                  <button type="button" onClick={() => setFilterDate('')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {filterWeight !== 'Todos' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Peso: {weightFilterLabel[filterWeight] || filterWeight}
                  <button type="button" onClick={() => setFilterWeight('Todos')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {colTracking.trim() !== '' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Tracking: {colTracking}
                  <button type="button" onClick={() => setColTracking('')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {colClient.trim() !== '' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Cliente: {colClient}
                  <button type="button" onClick={() => setColClient('')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}

              {colInvoiceSearch.trim() !== '' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
                  Factura: {colInvoiceSearch}
                  <button type="button" onClick={() => setColInvoiceSearch('')} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X size={12} />
                  </button>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Barra de acciones masivas (exclusiva Master) */}
        {isMaster && selectedIds.length > 0 && (
          <div className="px-4 py-2.5 bg-gradient-to-r from-[#0B2737]/[0.06] via-slate-50 to-[#0B2737]/[0.04] border-b border-brand-blue/20 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#0B2737] text-brand-yellow text-[10px] font-bold uppercase tracking-wider">
                Master
              </span>
              <span className="font-bold text-slate-900 tabular-nums">
                {selectedIds.length} {selectedIds.length === 1 ? 'paquete seleccionado' : 'paquetes seleccionados'}
              </span>
              {filteredInventory.length > selectedIds.length && (
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="px-2.5 py-1 rounded-md bg-white hover:bg-brand-blue/10 text-brand-blue border border-brand-blue/25 font-semibold transition-colors cursor-pointer"
                >
                  Seleccionar todos los filtrados ({filteredInventory.length})
                </button>
              )}
              <button
                type="button"
                onClick={clearSelection}
                className="px-2 py-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 font-medium transition-colors cursor-pointer"
              >
                Limpiar
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setBulkActionModal('deliver')}
                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                title="Marcar paquetes seleccionados como Entregados"
              >
                <CheckCircle2 size={14} />
                <span>Dar salida</span>
              </button>

              <button
                type="button"
                onClick={() => setBulkActionModal('return_warehouse')}
                className="h-8 px-2.5 rounded-lg bg-white hover:bg-amber-50 text-amber-700 border border-amber-200/90 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Devolver paquetes seleccionados a En Bodega"
              >
                <Clock size={13} />
                <span>A Bodega</span>
              </button>

              <button
                type="button"
                onClick={() => setBulkActionModal('change_transport')}
                className="h-8 px-2.5 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-sky-200/90 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Cambiar vía (Aéreo / Marítimo) en lote"
              >
                <Plane size={13} />
                <span>Vía</span>
              </button>

              <button
                type="button"
                onClick={() => setBulkActionModal('change_company')}
                className="h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/90 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Cambiar empresa en lote"
              >
                <Building2 size={13} />
                <span>Empresa</span>
              </button>

              <button
                type="button"
                onClick={handleExportSelectedExcel}
                className="h-8 px-2.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200/90 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Exportar únicamente los paquetes seleccionados a Excel"
              >
                <Download size={13} />
                <span>Excel</span>
              </button>

              <div className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:block" />

              <button
                type="button"
                onClick={() => setBulkDeleteOpen(true)}
                className="h-8 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                title="Eliminar paquetes seleccionados"
              >
                <Trash2 size={13} />
                <span>Eliminar ({selectedIds.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* 4. Tabla de inventario con encabezado sticky y scroll interno en una sola pantalla */}
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-sm border-b border-slate-200/90">
              <tr className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold select-none">
                {isMaster && (
                  <th className="py-2.5 px-2 pl-4 text-center w-10">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleSelectPage}
                      disabled={paginatedInventory.length === 0}
                      aria-label="Seleccionar todos en esta página"
                      title="Seleccionar todos en esta página"
                      className="w-4 h-4 rounded border-slate-300 text-brand-blue focus:ring-brand-blue cursor-pointer accent-[#0B2737] align-middle"
                    />
                  </th>
                )}
                <th className={`py-2.5 px-3 ${isMaster ? 'pl-2' : 'pl-5'} text-center w-12`}>#</th>
                <th
                  className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100/80 transition-colors"
                  onClick={() => handleSort('tracking')}
                  title="Ordenar por Tracking"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Tracking</span>
                    {sortField === 'tracking' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp size={13} className="text-brand-blue" />
                      ) : (
                        <ArrowDown size={13} className="text-brand-blue" />
                      )
                    ) : (
                      <ArrowUpDown size={13} className="text-slate-300" />
                    )}
                  </div>
                </th>

                {visibleColumns.client && (
                  <th
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100/80 transition-colors"
                    onClick={() => handleSort('client')}
                    title="Ordenar por Cliente"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Cliente</span>
                      {sortField === 'client' ? (
                        sortOrder === 'asc' ? (
                          <ArrowUp size={13} className="text-brand-blue" />
                        ) : (
                          <ArrowDown size={13} className="text-brand-blue" />
                        )
                      ) : (
                        <ArrowUpDown size={13} className="text-slate-300" />
                      )}
                    </div>
                  </th>
                )}

                {visibleColumns.company && (
                  <th
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100/80 transition-colors"
                    onClick={() => handleSort('company')}
                    title="Ordenar por Empresa"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Empresa</span>
                      {sortField === 'company' ? (
                        sortOrder === 'asc' ? (
                          <ArrowUp size={13} className="text-brand-blue" />
                        ) : (
                          <ArrowDown size={13} className="text-brand-blue" />
                        )
                      ) : (
                        <ArrowUpDown size={13} className="text-slate-300" />
                      )}
                    </div>
                  </th>
                )}

                {visibleColumns.weight && (
                  <th
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100/80 transition-colors"
                    onClick={() => handleSort('weight')}
                    title="Ordenar por Peso"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Peso</span>
                      {sortField === 'weight' ? (
                        sortOrder === 'asc' ? (
                          <ArrowUp size={13} className="text-brand-blue" />
                        ) : (
                          <ArrowDown size={13} className="text-brand-blue" />
                        )
                      ) : (
                        <ArrowUpDown size={13} className="text-slate-300" />
                      )}
                    </div>
                  </th>
                )}

                {visibleColumns.invoice && (
                  <th
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100/80 transition-colors"
                    onClick={() => handleSort('invoice')}
                    title="Ordenar por Factura"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Factura</span>
                      {sortField === 'invoice' ? (
                        sortOrder === 'asc' ? (
                          <ArrowUp size={13} className="text-brand-blue" />
                        ) : (
                          <ArrowDown size={13} className="text-brand-blue" />
                        )
                      ) : (
                        <ArrowUpDown size={13} className="text-slate-300" />
                      )}
                    </div>
                  </th>
                )}

                {visibleColumns.date && (
                  <th
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100/80 transition-colors"
                    onClick={() => handleSort('date')}
                    title="Ordenar por Fecha de Ingreso"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Fecha de Ingreso</span>
                      {sortField === 'date' ? (
                        sortOrder === 'asc' ? (
                          <ArrowUp size={13} className="text-brand-blue" />
                        ) : (
                          <ArrowDown size={13} className="text-brand-blue" />
                        )
                      ) : (
                        <ArrowUpDown size={13} className="text-slate-300" />
                      )}
                    </div>
                  </th>
                )}

                {visibleColumns.status && (
                  <th
                    className="py-2.5 px-3.5 cursor-pointer hover:bg-slate-100/80 transition-colors"
                    onClick={() => handleSort('status')}
                    title="Ordenar por Estado Interno"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Estado Interno</span>
                      {sortField === 'status' ? (
                        sortOrder === 'asc' ? (
                          <ArrowUp size={13} className="text-brand-blue" />
                        ) : (
                          <ArrowDown size={13} className="text-brand-blue" />
                        )
                      ) : (
                        <ArrowUpDown size={13} className="text-slate-300" />
                      )}
                    </div>
                  </th>
                )}

                <th className="py-2.5 px-3.5 pr-5 text-right">Acciones</th>
              </tr>

              {/* Fila opcional de filtros directos por columna */}
              {showColumnFiltersRow && (
                <tr className="bg-slate-50 border-t border-slate-200/70 text-xs">
                  {isMaster && <th className="py-1.5 px-2 pl-4" />}
                  <th className={`py-1.5 px-2 ${isMaster ? 'pl-2' : 'pl-5'} text-center text-slate-400`}>
                    <Filter size={11} className="mx-auto" />
                  </th>
                  <th className="py-1.5 px-2.5">
                    <input
                      type="text"
                      placeholder="Filtrar tracking..."
                      value={colTracking}
                      onChange={e => setColTracking(e.target.value)}
                      className="w-full px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-normal text-slate-700 focus:border-brand-blue focus:outline-none"
                    />
                  </th>
                  {visibleColumns.client && (
                    <th className="py-1.5 px-2.5">
                      <input
                        type="text"
                        placeholder="Filtrar cliente..."
                        value={colClient}
                        onChange={e => setColClient(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-normal text-slate-700 focus:border-brand-blue focus:outline-none"
                      />
                    </th>
                  )}
                  {visibleColumns.company && (
                    <th className="py-1.5 px-2.5">
                      <select
                        value={filterCompany}
                        onChange={e => setFilterCompany(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:border-brand-blue focus:outline-none"
                      >
                        <option value="Todas">Todas</option>
                        <option value="JRS CARGO">JRS CARGO</option>
                        <option value="ATLANTIC IMPORTS">ATLANTIC IMPORTS</option>
                        <option value="JR LOGISTICS">JR LOGISTICS</option>
                        <option value="TRINITY BOX">TRINITY BOX</option>
                      </select>
                    </th>
                  )}
                  {visibleColumns.weight && (
                    <th className="py-1.5 px-2.5">
                      <select
                        value={filterWeight}
                        onChange={e => setFilterWeight(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:border-brand-blue focus:outline-none"
                      >
                        <option value="Todos">Todos</option>
                        <option value="light">≤ 5 lbs</option>
                        <option value="medium">5 - 15 lbs</option>
                        <option value="heavy">&gt; 15 lbs</option>
                      </select>
                    </th>
                  )}
                  {visibleColumns.invoice && (
                    <th className="py-1.5 px-2.5">
                      <select
                        value={filterInvoice}
                        onChange={e => setFilterInvoice(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:border-brand-blue focus:outline-none"
                      >
                        <option value="Todas">Todas</option>
                        <option value="Facturado">Facturado</option>
                        <option value="Sin Factura">Sin Factura</option>
                      </select>
                    </th>
                  )}
                  {visibleColumns.date && (
                    <th className="py-1.5 px-2.5">
                      <input
                        type="date"
                        value={filterDate}
                        onChange={e => setFilterDate(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-normal text-slate-700 focus:border-brand-blue focus:outline-none"
                      />
                    </th>
                  )}
                  {visibleColumns.status && (
                    <th className="py-1.5 px-2.5">
                      <select
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:border-brand-blue focus:outline-none"
                      >
                        <option value="Todos">Todos</option>
                        <option value="En Bodega">En Bodega</option>
                        <option value="Entregado">Entregados</option>
                      </select>
                    </th>
                  )}
                  <th className="py-1.5 px-2.5 pr-5 text-right">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="px-2 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-md text-[11px] font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X size={11} /> Limpiar
                      </button>
                    )}
                  </th>
                </tr>
              )}
            </thead>

            <tbody className="divide-y divide-slate-100 text-[13px]">
              {initialLoading ? (
                // Skeletons de carga ultrarrápida inicial
                [...Array(8)].map((_, i) => (
                  <tr key={`skel-${i}`} className="animate-pulse">
                    {isMaster && (
                      <td className="py-3 px-2 pl-4 text-center">
                        <div className="h-4 w-4 bg-slate-200/70 rounded mx-auto" />
                      </td>
                    )}
                    <td className={`py-3 px-3 ${isMaster ? 'pl-2' : 'pl-5'} text-center`}>
                      <div className="h-4 w-6 bg-slate-200/70 rounded mx-auto" />
                    </td>
                    <td className="py-3 px-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-md bg-slate-200/70 shrink-0" />
                        <div className="space-y-1.5 w-40">
                          <div className="h-3.5 bg-slate-200/70 rounded w-full" />
                          <div className="h-2.5 bg-slate-100 rounded w-20" />
                        </div>
                      </div>
                    </td>
                    {visibleColumns.client && (
                      <td className="py-3 px-3.5">
                        <div className="h-3.5 bg-slate-200/70 rounded w-32" />
                      </td>
                    )}
                    {visibleColumns.company && (
                      <td className="py-3 px-3.5">
                        <div className="h-5 bg-slate-200/70 rounded-md w-24" />
                      </td>
                    )}
                    {visibleColumns.weight && (
                      <td className="py-3 px-3.5">
                        <div className="h-3.5 bg-slate-200/70 rounded w-16" />
                      </td>
                    )}
                    {visibleColumns.invoice && (
                      <td className="py-3 px-3.5">
                        <div className="h-5 bg-slate-200/70 rounded-md w-16" />
                      </td>
                    )}
                    {visibleColumns.date && (
                      <td className="py-3 px-3.5">
                        <div className="h-3.5 bg-slate-200/70 rounded w-20" />
                      </td>
                    )}
                    {visibleColumns.status && (
                      <td className="py-3 px-3.5">
                        <div className="h-5 bg-slate-200/70 rounded-full w-24" />
                      </td>
                    )}
                    <td className="py-3 px-3.5 pr-5 text-right">
                      <div className="h-7 w-20 bg-slate-200/70 rounded-md ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={isMaster ? 10 : 9} className="py-12 px-6 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <Package size={28} className="text-slate-300" />
                      <p className="text-sm font-medium text-slate-600">No se encontraron paquetes con los filtros seleccionados</p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="mt-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Restablecer filtros
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedInventory.map((item, index) => {
                  const isDelivered = (item.status || '').toLowerCase().includes('entregad');
                  const shelfCode = item.shelfCode || shelfMap.get(item.id.trim().toUpperCase());
                  const invNumber = item.invoiceNumber;
                  const invId = item.invoiceId;
                  const isSelected = selectedDetailItem?.id === item.id;
                  const isChecked = isMaster && selectedIdSet.has(item.id);
                  const rowNumber = pageSize === 'all' ? index + 1 : (currentPage - 1) * Number(pageSize) + index + 1;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedDetailItem(item)}
                      className={`transition-colors group cursor-pointer ${
                        isChecked
                          ? 'bg-brand-blue/[0.07] hover:bg-brand-blue/[0.11]'
                          : isSelected
                          ? 'bg-brand-blue/[0.04]'
                          : 'hover:bg-slate-50/90'
                      }`}
                    >
                      {isMaster && (
                        <td
                          className="py-2.5 px-2 pl-4 text-center"
                          onClick={e => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectOne(item.id)}
                            aria-label={`Seleccionar paquete ${item.id}`}
                            className="w-4 h-4 rounded border-slate-300 text-brand-blue focus:ring-brand-blue cursor-pointer accent-[#0B2737] align-middle"
                          />
                        </td>
                      )}
                      <td className={`py-2.5 px-3 ${isMaster ? 'pl-2' : 'pl-5'} text-center`}>
                        <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                          {rowNumber}
                        </span>
                      </td>

                      {/* Tracking con botón de fotos, icono de copiar y badge de estante */}
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              handleViewPhotos(item.id);
                            }}
                            disabled={loadingPhotosFor === item.id}
                            className="w-7 h-7 rounded-md bg-slate-100/80 hover:bg-brand-blue/10 text-brand-blue flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                            title="Ver fotos de WorldBox"
                          >
                            {loadingPhotosFor === item.id ? (
                              <div className="w-3.5 h-3.5 rounded-full border-2 border-brand-blue border-t-transparent animate-spin" />
                            ) : (
                              <Package size={14} />
                            )}
                          </button>

                          <div className="min-w-0 flex flex-col">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-bold text-slate-900 group-hover:text-brand-blue transition-colors truncate">
                                {item.id}
                              </span>
                              <button
                                type="button"
                                onClick={e => handleCopyTracking(item.id, e)}
                                className="p-1 rounded text-slate-400 hover:text-brand-blue hover:bg-slate-100 opacity-70 group-hover:opacity-100 transition-all cursor-pointer"
                                title="Copiar número de tracking"
                              >
                                {copiedTracking === item.id ? (
                                  <Check size={12} className="text-emerald-600" />
                                ) : (
                                  <Copy size={12} />
                                )}
                              </button>
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                  item.transportType === 'Marítimo'
                                    ? 'bg-[#0B2737]/10 text-[#0B2737] border-[#0B2737]/25'
                                    : 'bg-sky-50 text-sky-700 border-sky-200/80'
                                }`}
                              >
                                {item.transportType === 'Marítimo' ? (
                                  <>
                                    <Anchor size={10} />
                                    <span>Marítimo</span>
                                  </>
                                ) : (
                                  <>
                                    <Plane size={10} />
                                    <span>Aéreo</span>
                                  </>
                                )}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                              {shelfCode && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0B1D2B] text-brand-yellow text-[10px] font-bold font-mono w-fit">
                                  <MapPin size={9} />
                                  {shelfCode}
                                </span>
                              )}
                              {item.note && (
                                <span
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/70 text-[10px] font-medium max-w-[230px] truncate"
                                  title={`Nota: ${item.note}`}
                                >
                                  <FileText size={9} className="shrink-0 text-amber-600" />
                                  <span className="truncate">Nota: {item.note}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {visibleColumns.client && (
                        <td className="py-2.5 px-3.5 font-medium text-slate-800 max-w-[200px] truncate" title={item.client}>
                          {item.client}
                        </td>
                      )}

                      {visibleColumns.company && (
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">
                            {item.company}
                          </span>
                        </td>
                      )}

                      {visibleColumns.weight && (
                        <td className="py-2.5 px-3.5 text-slate-600 whitespace-nowrap tabular-nums">
                          <span className="font-medium text-slate-800">{item.weight}</span>
                          {item.weight &&
                            !item.weight.toLowerCase().includes('kg') &&
                            !item.weight.toLowerCase().includes('ft') &&
                            !item.weight.toLowerCase().includes('pie') && (
                              <span className="text-slate-400 text-xs ml-1">
                                / {(parseFloat(item.weight) * 0.453592).toFixed(2)} kg
                              </span>
                            )}
                        </td>
                      )}

                      {visibleColumns.invoice && (
                        <td className="py-2.5 px-3.5 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                          {invNumber ? (
                            <Link
                              href={'/admin/facturacion/' + (invId || '')}
                              className="inline-flex items-center gap-1 px-2 py-0.5 bg-brand-blue/[0.08] text-brand-blue border border-brand-blue/15 rounded-md text-xs font-semibold hover:bg-brand-blue/15 transition-colors"
                            >
                              <FileText size={11} />
                              {invNumber}
                            </Link>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>
                      )}

                      {visibleColumns.date && (
                        <td className="py-2.5 px-3.5 text-slate-500 whitespace-nowrap tabular-nums text-xs">
                          {item.date}
                        </td>
                      )}

                      {visibleColumns.status && (
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              isDelivered
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                : 'bg-brand-blue/[0.08] text-brand-blue border-brand-blue/15'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isDelivered ? 'bg-emerald-500' : 'bg-brand-yellow'
                              }`}
                            />
                            {isDelivered ? 'Entregado' : 'En Bodega'}
                          </span>
                        </td>
                      )}

                      <td className="py-2.5 px-3.5 pr-5 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-0.5">
                          <button
                            type="button"
                            onClick={() => setSelectedDetailItem(item)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            title="Ver detalles"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={e => openEditModal(item, e)}
                            className="p-1.5 text-slate-500 hover:text-brand-blue hover:bg-brand-blue/10 rounded-md transition-colors cursor-pointer"
                            title="Editar"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setDeletingItem(item);
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Tabla con Paginación de Alto Rendimiento */}
        <div className="px-4 py-2.5 bg-slate-50/90 border-t border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-slate-600 shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              Mostrando{' '}
              <strong className="font-semibold text-slate-800">
                {filteredInventory.length === 0
                  ? 0
                  : pageSize === 'all'
                  ? `1 - ${filteredInventory.length}`
                  : `${(currentPage - 1) * Number(pageSize) + 1} - ${Math.min(
                      currentPage * Number(pageSize),
                      filteredInventory.length
                    )}`}
              </strong>{' '}
              de <strong className="font-semibold text-slate-800">{filteredInventory.length}</strong> paquetes
              {filteredInventory.length !== inventory.length && (
                <span className="text-slate-400 ml-1">(filtrados de {inventory.length})</span>
              )}
            </span>

            <div className="flex items-center gap-1.5 ml-1 sm:ml-2">
              <span className="text-slate-400 text-[11px]">Por página:</span>
              <select
                value={pageSize}
                onChange={e => {
                  const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                  setPageSize(val);
                  setCurrentPage(1);
                }}
                className="h-7 px-2 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-700 shadow-sm focus:outline-none focus:border-brand-blue cursor-pointer"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={200}>200</option>
                <option value="all">Todos ({filteredInventory.length})</option>
              </select>
            </div>
          </div>

          {/* Controles de navegación de página */}
          {totalPages > 1 && pageSize !== 'all' && (
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="h-8 w-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                title="Primera página"
              >
                <ChevronsLeft size={14} />
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors shadow-sm cursor-pointer"
                title="Página anterior"
              >
                <ChevronLeft size={14} />
                <span className="hidden sm:inline">Anterior</span>
              </button>

              {/* Botones de páginas numéricas con elipsis inteligente */}
              <div className="flex items-center gap-1 mx-1">
                {(() => {
                  const pages: (number | string)[] = [];
                  if (totalPages <= 7) {
                    for (let i = 1; i <= totalPages; i++) pages.push(i);
                  } else {
                    pages.push(1);
                    if (currentPage > 3) pages.push('ellipsis-start');
                    const start = Math.max(2, currentPage - 1);
                    const end = Math.min(totalPages - 1, currentPage + 1);
                    for (let i = start; i <= end; i++) {
                      if (!pages.includes(i)) pages.push(i);
                    }
                    if (currentPage < totalPages - 2) pages.push('ellipsis-end');
                    if (!pages.includes(totalPages)) pages.push(totalPages);
                  }

                  return pages.map((p, idx) => {
                    if (typeof p === 'string') {
                      return (
                        <span key={`el-${idx}`} className="px-1 text-slate-400 font-bold text-xs select-none">
                          …
                        </span>
                      );
                    }
                    const isCur = p === currentPage;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setCurrentPage(p)}
                        className={`h-8 min-w-[32px] px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          isCur
                            ? 'bg-brand-blue text-white shadow-sm'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-sm'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  });
                })()}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors shadow-sm cursor-pointer"
                title="Página siguiente"
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight size={14} />
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="h-8 w-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                title="Última página"
              >
                <ChevronsRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 5. Panel de detalle lateral (Drawer) */}
      {selectedDetailItem && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] flex justify-end animate-fade-in"
          onClick={() => setSelectedDetailItem(null)}
        >
          <div
            className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Encabezado del Drawer */}
            <div className="p-5 border-b border-slate-200/80 bg-slate-50/60 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Detalle de Paquete
                </span>
                <div className="flex items-center gap-2">
                  <h3 className="font-mono font-black text-base text-slate-900 truncate">
                    {selectedDetailItem.id}
                  </h3>
                  <button
                    type="button"
                    onClick={e => handleCopyTracking(selectedDetailItem.id, e)}
                    className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-500 hover:text-brand-blue hover:border-brand-blue/30 transition-colors shrink-0 cursor-pointer"
                    title="Copiar tracking"
                  >
                    {copiedTracking === selectedDetailItem.id ? (
                      <Check size={13} className="text-emerald-600" />
                    ) : (
                      <Copy size={13} />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Cuerpo del Drawer */}
            <div className="p-5 overflow-y-auto flex-1 space-y-5">
              {/* Estado y Ubicación */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Estado Interno
                  </span>
                  {(() => {
                    const isDel = (selectedDetailItem.status || '').toLowerCase().includes('entregad');
                    return (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                          isDel
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-brand-blue/10 text-brand-blue border-brand-blue/20'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${isDel ? 'bg-emerald-500' : 'bg-brand-yellow'}`} />
                        {isDel ? 'Entregado' : 'En Bodega'}
                      </span>
                    );
                  })()}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                    Ubicación Física (QR)
                  </span>
                  {selectedDetailItem.shelfCode || shelfMap.get(selectedDetailItem.id.trim().toUpperCase()) ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0B1D2B] text-brand-yellow text-xs font-mono font-bold">
                      <MapPin size={12} />
                      {selectedDetailItem.shelfCode || shelfMap.get(selectedDetailItem.id.trim().toUpperCase())}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">Sin estante asignado</span>
                  )}
                </div>
              </div>

              {/* Información registrada */}
              <div className="rounded-xl border border-slate-200/80 divide-y divide-slate-100">
                <div className="p-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <User size={14} className="text-slate-400" />
                    <span>Cliente</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-900 text-right">
                    {selectedDetailItem.client || '—'}
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <Building2 size={14} className="text-slate-400" />
                    <span>Empresa</span>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-semibold">
                    {selectedDetailItem.company || 'JRS CARGO'}
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    {selectedDetailItem.transportType === 'Marítimo' ? (
                      <Anchor size={14} className="text-[#12435E]" />
                    ) : (
                      <Plane size={14} className="text-sky-500" />
                    )}
                    <span>Vía de Envío</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      selectedDetailItem.transportType === 'Marítimo'
                        ? 'bg-[#0B2737]/10 text-[#0B2737] border-[#0B2737]/25'
                        : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}
                  >
                    {selectedDetailItem.transportType === 'Marítimo' ? (
                      <>
                        <Anchor size={11} />
                        <span>Marítimo</span>
                      </>
                    ) : (
                      <>
                        <Plane size={11} />
                        <span>Aéreo</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <Scale size={14} className="text-slate-400" />
                    <span>
                      {(selectedDetailItem.weight || '').toLowerCase().includes('ft') ||
                      (selectedDetailItem.weight || '').toLowerCase().includes('pie')
                        ? 'Volumen (Pie Cúbico)'
                        : 'Peso Registrado'}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-900 tabular-nums">
                    {selectedDetailItem.weight}{' '}
                    {selectedDetailItem.weight &&
                    !selectedDetailItem.weight.toLowerCase().includes('kg') &&
                    !selectedDetailItem.weight.toLowerCase().includes('ft') &&
                    !selectedDetailItem.weight.toLowerCase().includes('pie')
                      ? `(${(parseFloat(selectedDetailItem.weight) * 0.453592).toFixed(2)} kg)`
                      : ''}
                  </span>
                </div>

                {selectedDetailItem.note && (
                  <div className="p-3.5 space-y-1.5 bg-amber-50/40">
                    <div className="flex items-center gap-1.5 text-amber-800 text-xs font-bold">
                      <FileText size={13} className="text-amber-600" />
                      <span>
                        {selectedDetailItem.transportType === 'Marítimo'
                          ? 'Nota de Marítimo'
                          : 'Nota / Observaciones'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed break-words">
                      {selectedDetailItem.note}
                    </p>
                  </div>
                )}

                <div className="p-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <Calendar size={14} className="text-slate-400" />
                    <span>Fecha de Ingreso</span>
                  </div>
                  <span className="text-xs font-medium text-slate-700 tabular-nums">
                    {selectedDetailItem.date}
                  </span>
                </div>

                <div className="p-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <FileText size={14} className="text-slate-400" />
                    <span>Factura Asociada</span>
                  </div>
                  {(() => {
                    const invNumber = selectedDetailItem.invoiceNumber;
                    const invId = selectedDetailItem.invoiceId;
                    if (invNumber) {
                      return (
                        <Link
                          href={'/admin/facturacion/' + (invId || '')}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-brand-blue/10 text-brand-blue rounded-md text-xs font-bold hover:bg-brand-blue/20 transition-colors"
                        >
                          <span>{invNumber}</span>
                          <ExternalLink size={11} />
                        </Link>
                      );
                    }
                    const fallbackInv = getInvoiceForTracking(selectedDetailItem.id);
                    if (fallbackInv) {
                      return (
                        <Link
                          href={'/admin/facturacion/' + fallbackInv.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-brand-blue/10 text-brand-blue rounded-md text-xs font-bold hover:bg-brand-blue/20 transition-colors"
                        >
                          <span>{fallbackInv.number}</span>
                          <ExternalLink size={11} />
                        </Link>
                      );
                    }
                    return <span className="text-xs text-slate-400">Sin facturar</span>;
                  })()}
                </div>
              </div>

              {/* Botón de Evidencia Fotográfica WorldBox */}
              <button
                type="button"
                onClick={() => handleViewPhotos(selectedDetailItem.id)}
                disabled={loadingPhotosFor === selectedDetailItem.id}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Package size={15} className="text-brand-blue" />
                <span>
                  {loadingPhotosFor === selectedDetailItem.id
                    ? 'Consultando fotos en WorldBox...'
                    : 'Ver Fotos del Paquete (WorldBox)'}
                </span>
              </button>
            </div>

            {/* Acciones del Pie del Drawer */}
            <div className="p-4 border-t border-slate-200/80 bg-slate-50/60 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => openEditModal(selectedDetailItem)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-brand-blue hover:bg-[#0e354b] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Pencil size={14} />
                <span>Editar Paquete</span>
              </button>
              <button
                type="button"
                onClick={() => setDeletingItem(selectedDetailItem)}
                className="py-2.5 px-3.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Eliminar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edición */}
      {editingItem && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-brand-blue text-lg">Editar Paquete</h3>
              <button onClick={() => setEditingItem(null)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={async e => {
                e.preventDefault();
                setIsSaving(true);

                const updates = {
                  id: editingItem.id !== originalTracking ? editingItem.id : undefined,
                  client: editingItem.client,
                  weight: editingItem.weight,
                  company: editingItem.company,
                  status: editingItem.status,
                  transportType: editingItem.transportType,
                  note: editingItem.note || '',
                  updated_at: new Date().toISOString()
                };

                try {
                  const res = await fetch(`/api/inventory/${originalTracking}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updates)
                  });
                  if (res.ok) {
                    setInventory(prev => prev.map(p => (p.id === originalTracking ? editingItem : p)));
                    if (selectedDetailItem?.id === originalTracking) {
                      setSelectedDetailItem(editingItem);
                    }
                    setEditingItem(null);
                  } else {
                    await showAlert('Aviso', 'Error al guardar los cambios');
                  }
                } catch {
                  await showAlert('Aviso', 'Error de conexión al guardar');
                } finally {
                  setIsSaving(false);
                }
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Tracking</label>
                <input
                  type="text"
                  value={editingItem.id}
                  onChange={e => setEditingItem({ ...editingItem, id: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl focus:border-brand-blue focus:ring-0 text-sm font-mono"
                />
              </div>

              {originalTracking !== editingItem.id && (
                <div className="bg-orange-50 border border-orange-100 p-4 rounded-xl space-y-3">
                  <div className="flex gap-2 items-center text-orange-800">
                    <AlertTriangle size={16} />
                    <span className="text-sm font-bold">Justificación de Cambio de Tracking</span>
                  </div>
                  <textarea
                    required
                    value={trackingJustification}
                    onChange={e => setTrackingJustification(e.target.value)}
                    placeholder="¿Por qué se está modificando el número de tracking original?"
                    className="w-full text-sm px-4 py-2 rounded-lg border border-orange-200 focus:ring-0 focus:border-orange-400 bg-white"
                    rows={2}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Vía de Envío</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingItem({ ...editingItem, transportType: 'Aéreo' })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      editingItem.transportType !== 'Marítimo'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <Plane size={14} />
                    <span>Aéreo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingItem({ ...editingItem, transportType: 'Marítimo' })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      editingItem.transportType === 'Marítimo'
                        ? 'bg-[#0B2737] text-white border-[#0B2737]'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <Anchor size={14} />
                    <span>Marítimo</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Cliente</label>
                <input
                  type="text"
                  value={editingItem.client}
                  onChange={e => setEditingItem({ ...editingItem, client: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:border-brand-blue focus:ring-0 text-sm font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Empresa / Proveedor</label>
                <select
                  value={editingItem.company || 'JRS CARGO'}
                  onChange={e => setEditingItem({ ...editingItem, company: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:border-brand-blue focus:ring-0 text-sm font-medium bg-white"
                >
                  <option value="JRS CARGO">JRS CARGO</option>
                  <option value="ATLANTIC IMPORTS">ATLANTIC IMPORTS</option>
                  <option value="JR LOGISTICS">JR LOGISTICS</option>
                  <option value="TRINITY BOX">TRINITY BOX</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    {editingItem.transportType === 'Marítimo' ? 'Peso / Pie Cúbico (ft³)' : 'Peso'}
                  </label>
                  <input
                    type="text"
                    value={editingItem.weight}
                    onChange={e => setEditingItem({ ...editingItem, weight: e.target.value })}
                    placeholder={editingItem.transportType === 'Marítimo' ? 'Ej. 2.5 ft³' : 'Ej. 3 lbs'}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:border-brand-blue focus:ring-0 text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Estado</label>
                  <select
                    value={(editingItem.status || '').toLowerCase().includes('entregad') ? 'Entregado' : 'En Bodega'}
                    onChange={e => setEditingItem({ ...editingItem, status: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:border-brand-blue focus:ring-0 text-sm font-medium"
                  >
                    <option value="En Bodega">En Bodega</option>
                    <option value="Entregado">Entregado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  {editingItem.transportType === 'Marítimo' ? 'Nota de Marítimo / Observaciones' : 'Nota / Observaciones'}
                </label>
                <textarea
                  value={editingItem.note || ''}
                  onChange={e => setEditingItem({ ...editingItem, note: e.target.value })}
                  placeholder="Agrega o edita una nota para este paquete..."
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:border-brand-blue focus:ring-0 text-sm"
                  rows={2}
                />
              </div>

              <div className="pt-4 mt-4 border-t border-gray-100 flex gap-3">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="flex-1 py-3 font-bold text-gray-500 hover:bg-gray-50 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 font-bold bg-brand-blue text-white rounded-xl hover:bg-brand-blue/90 disabled:opacity-50 transition-colors"
                >
                  {isSaving ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Eliminación */}
      {deletingItem && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-red-50">
              <h3 className="font-bold text-red-600 text-lg flex items-center gap-2">
                <AlertCircle size={20} /> Eliminar Paquete
              </h3>
              <button onClick={() => setDeletingItem(null)} className="text-red-400 hover:text-red-600">
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={async e => {
                e.preventDefault();
                setIsSaving(true);
                try {
                  if (currentUser?.role === 'admin' || currentUser?.role === 'admin_pro') {
                    // Soft-delete: mark as "Eliminado" using PATCH (more reliable with Supabase RLS)
                    const res = await fetch(`/api/inventory/${deletingItem.id}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ status: 'Eliminado' })
                    });
                    if (res.ok) {
                      setInventory(prev => prev.filter(p => p.id !== deletingItem.id));
                      if (selectedDetailItem?.id === deletingItem.id) {
                        setSelectedDetailItem(null);
                      }
                      setDeletingItem(null);
                      setDeleteReason('');
                      await showAlert('Éxito', 'Paquete eliminado correctamente.');
                    } else {
                      const errorData = await res.json().catch(() => ({ error: 'Error desconocido' }));
                      await showAlert('Error', errorData.error || 'No se pudo eliminar el paquete.');
                    }
                  } else {
                    // Request deletion for regular user
                    const res = await fetch('/api/deletion-requests', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        package_id: deletingItem.id,
                        requested_by: currentUser?.username || 'user',
                        reason: deleteReason
                      })
                    });
                    if (res.ok) {
                      await showAlert('Aviso', 'Solicitud enviada al Administrador Principal para su aprobación.');
                      setDeletingItem(null);
                      setDeleteReason('');
                    } else {
                      await showAlert('Aviso', 'Error al enviar la solicitud');
                    }
                  }
                } catch {
                  await showAlert('Aviso', 'Error de conexión');
                } finally {
                  setIsSaving(false);
                }
              }}
              className="p-6 space-y-4"
            >
              <p className="text-sm text-gray-600">
                {(currentUser?.role === 'admin' || currentUser?.role === 'admin_pro')
                  ? `¿Estás seguro de que deseas eliminar permanentemente el paquete con tracking `
                  : `¿Estás seguro de solicitar la eliminación del paquete con tracking `}
                <strong className="text-gray-900">{deletingItem.id}</strong>?
                {(currentUser?.role === 'admin' || currentUser?.role === 'admin_pro')
                  ? ' Esta acción no se puede deshacer.'
                  : ' El Administrador Principal deberá aprobar esta solicitud.'}
              </p>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Motivo / Justificación
                </label>
                <textarea
                  required
                  value={deleteReason}
                  onChange={e => setDeleteReason(e.target.value)}
                  placeholder="Por favor, indica el motivo de la eliminación..."
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-red-400 focus:ring-0 text-sm"
                  rows={3}
                />
              </div>

              <div className="pt-4 mt-4 border-t border-gray-100 flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeletingItem(null)}
                  className="flex-1 py-3 font-bold text-gray-500 hover:bg-gray-50 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !deleteReason.trim()}
                  className="flex-1 py-3 font-bold bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {isSaving
                    ? (currentUser?.role === 'admin' || currentUser?.role === 'admin_pro')
                      ? 'Eliminando...'
                      : 'Enviando...'
                    : (currentUser?.role === 'admin' || currentUser?.role === 'admin_pro')
                    ? 'Eliminar Paquete'
                    : 'Solicitar Eliminación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Acción Masiva (Dar salida / Devolver a Bodega / Cambiar Vía / Cambiar Empresa) */}
      {isMaster && bulkActionModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => {
            if (!bulkActionRunning) setBulkActionModal(null);
          }}
        >
          <div
            className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div
              className={`p-6 border-b flex justify-between items-center ${
                bulkActionModal === 'deliver'
                  ? 'bg-emerald-50 border-emerald-100'
                  : bulkActionModal === 'return_warehouse'
                  ? 'bg-amber-50 border-amber-100'
                  : 'bg-slate-50 border-slate-200/80'
              }`}
            >
              <h3
                className={`font-bold text-lg flex items-center gap-2 ${
                  bulkActionModal === 'deliver'
                    ? 'text-emerald-700'
                    : bulkActionModal === 'return_warehouse'
                    ? 'text-amber-700'
                    : 'text-brand-blue'
                }`}
              >
                {bulkActionModal === 'deliver' && (
                  <>
                    <CheckCircle2 size={20} />
                    <span>Dar Salida a {selectedIds.length} {selectedIds.length === 1 ? 'Paquete' : 'Paquetes'}</span>
                  </>
                )}
                {bulkActionModal === 'return_warehouse' && (
                  <>
                    <Clock size={20} />
                    <span>Devolver {selectedIds.length} {selectedIds.length === 1 ? 'Paquete' : 'Paquetes'} a Bodega</span>
                  </>
                )}
                {bulkActionModal === 'change_transport' && (
                  <>
                    <Plane size={20} />
                    <span>Cambiar Vía ({selectedIds.length} {selectedIds.length === 1 ? 'paquete' : 'paquetes'})</span>
                  </>
                )}
                {bulkActionModal === 'change_company' && (
                  <>
                    <Building2 size={20} />
                    <span>Cambiar Empresa ({selectedIds.length} {selectedIds.length === 1 ? 'paquete' : 'paquetes'})</span>
                  </>
                )}
              </h3>
              <button
                type="button"
                disabled={bulkActionRunning}
                onClick={() => setBulkActionModal(null)}
                className="text-slate-400 hover:text-slate-600 disabled:opacity-40 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleBulkActionSubmit} className="p-6 space-y-4">
              <p className="text-sm text-gray-600">
                {bulkActionModal === 'deliver' && (
                  <>
                    Se marcarán <strong className="text-gray-900">{selectedIds.length}</strong> paquetes como{' '}
                    <strong className="text-emerald-700">Entregado</strong> y se registrará la salida en el historial de cada uno.
                  </>
                )}
                {bulkActionModal === 'return_warehouse' && (
                  <>
                    Se revertirán <strong className="text-gray-900">{selectedIds.length}</strong> paquetes a estado{' '}
                    <strong className="text-amber-700">En Bodega</strong> y se registrará en su historial.
                  </>
                )}
                {bulkActionModal === 'change_transport' && (
                  <>
                    Selecciona la nueva vía de transporte que se aplicará a los{' '}
                    <strong className="text-gray-900">{selectedIds.length}</strong> paquetes seleccionados.
                  </>
                )}
                {bulkActionModal === 'change_company' && (
                  <>
                    Selecciona la empresa que se asignará a los{' '}
                    <strong className="text-gray-900">{selectedIds.length}</strong> paquetes seleccionados.
                  </>
                )}
              </p>

              {bulkActionModal === 'change_transport' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {(['Aéreo', 'Marítimo'] as PackageTransportType[]).map(t => (
                    <button
                      key={t}
                      type="button"
                      disabled={bulkActionRunning}
                      onClick={() => setBulkTargetTransport(t)}
                      className={`py-3 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        bulkTargetTransport === t
                          ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {t === 'Aéreo' ? <Plane size={15} /> : <Anchor size={15} />}
                      <span>{t}</span>
                    </button>
                  ))}
                </div>
              )}

              {bulkActionModal === 'change_company' && (
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    Empresa destino
                  </label>
                  <select
                    disabled={bulkActionRunning}
                    value={bulkTargetCompany}
                    onChange={e => setBulkTargetCompany(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:border-brand-blue focus:outline-none text-sm font-semibold text-slate-800"
                  >
                    <option value="JRS CARGO">JRS CARGO</option>
                    <option value="ATLANTIC IMPORTS">ATLANTIC IMPORTS</option>
                    <option value="JR LOGISTICS">JR LOGISTICS</option>
                    <option value="TRINITY BOX">TRINITY BOX</option>
                  </select>
                </div>
              )}

              {/* Vista previa de trackings seleccionados */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Trackings seleccionados
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {selectedIds.slice(0, 8).map(id => (
                    <span
                      key={id}
                      className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-slate-200 font-mono text-[11px] font-semibold text-slate-700"
                    >
                      {id}
                    </span>
                  ))}
                  {selectedIds.length > 8 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-brand-blue/10 text-brand-blue text-[11px] font-bold">
                      +{selectedIds.length - 8} más
                    </span>
                  )}
                </div>
              </div>

              {bulkActionRunning && bulkActionProgress.total > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-brand-blue">
                    <span>Actualizando paquetes...</span>
                    <span className="tabular-nums">
                      {bulkActionProgress.done} / {bulkActionProgress.total}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        bulkActionModal === 'deliver' ? 'bg-emerald-600' : 'bg-brand-blue'
                      }`}
                      style={{
                        width: `${Math.round((bulkActionProgress.done / bulkActionProgress.total) * 100)}%`
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 mt-4 border-t border-gray-100 flex gap-3">
                <button
                  type="button"
                  disabled={bulkActionRunning}
                  onClick={() => setBulkActionModal(null)}
                  className="flex-1 py-3 font-bold text-gray-500 hover:bg-gray-50 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={bulkActionRunning}
                  className={`flex-1 py-3 font-bold text-white rounded-xl disabled:opacity-50 transition-colors cursor-pointer ${
                    bulkActionModal === 'deliver'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : bulkActionModal === 'return_warehouse'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-brand-blue hover:bg-[#0e354b]'
                  }`}
                >
                  {bulkActionRunning
                    ? `Procesando (${bulkActionProgress.done}/${bulkActionProgress.total})...`
                    : bulkActionModal === 'deliver'
                    ? `Dar salida (${selectedIds.length})`
                    : bulkActionModal === 'return_warehouse'
                    ? `Devolver a Bodega (${selectedIds.length})`
                    : 'Aplicar cambio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Eliminación Masiva (exclusivo Master) */}
      {isMaster && bulkDeleteOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => {
            if (!bulkDeleting) setBulkDeleteOpen(false);
          }}
        >
          <div
            className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-6 border-b border-red-100 flex justify-between items-center bg-red-50">
              <h3 className="font-bold text-red-600 text-lg flex items-center gap-2">
                <AlertCircle size={20} />
                <span>Eliminar {selectedIds.length} {selectedIds.length === 1 ? 'Paquete' : 'Paquetes'}</span>
              </h3>
              <button
                type="button"
                disabled={bulkDeleting}
                onClick={() => setBulkDeleteOpen(false)}
                className="text-red-400 hover:text-red-600 disabled:opacity-40 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleBulkDelete} className="p-6 space-y-4">
              <p className="text-sm text-gray-600">
                Estás a punto de eliminar{' '}
                <strong className="text-gray-900">
                  {selectedIds.length} {selectedIds.length === 1 ? 'paquete' : 'paquetes'}
                </strong>{' '}
                del inventario local. Esta acción los marcará como eliminados y no se puede deshacer.
              </p>

              {/* Vista previa de trackings seleccionados */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Trackings seleccionados
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {selectedIds.slice(0, 8).map(id => (
                    <span
                      key={id}
                      className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-slate-200 font-mono text-[11px] font-semibold text-slate-700"
                    >
                      {id}
                    </span>
                  ))}
                  {selectedIds.length > 8 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-red-100 text-red-700 text-[11px] font-bold">
                      +{selectedIds.length - 8} más
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Motivo / Justificación
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => setBulkDeleteReason('Escaneados por error')}
                      className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      Escaneados por error
                    </button>
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => setBulkDeleteReason('Datos incompletos (0 lbs)')}
                      className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      Datos incompletos
                    </button>
                  </div>
                </div>
                <textarea
                  required
                  disabled={bulkDeleting}
                  value={bulkDeleteReason}
                  onChange={e => setBulkDeleteReason(e.target.value)}
                  placeholder="Indica el motivo de la eliminación masiva..."
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-red-400 focus:ring-0 text-sm disabled:bg-slate-50"
                  rows={3}
                />
              </div>

              {bulkDeleting && bulkDeleteProgress.total > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-red-700">
                    <span>Eliminando paquetes...</span>
                    <span className="tabular-nums">
                      {bulkDeleteProgress.done} / {bulkDeleteProgress.total}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-red-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-600 transition-all duration-200"
                      style={{
                        width: `${Math.round((bulkDeleteProgress.done / bulkDeleteProgress.total) * 100)}%`
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 mt-4 border-t border-gray-100 flex gap-3">
                <button
                  type="button"
                  disabled={bulkDeleting}
                  onClick={() => setBulkDeleteOpen(false)}
                  className="flex-1 py-3 font-bold text-gray-500 hover:bg-gray-50 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={bulkDeleting || !bulkDeleteReason.trim()}
                  className="flex-1 py-3 font-bold bg-red-600 text-white rounded-xl hover:bg-red-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {bulkDeleting
                    ? `Eliminando (${bulkDeleteProgress.done}/${bulkDeleteProgress.total})...`
                    : `Eliminar ${selectedIds.length} ${selectedIds.length === 1 ? 'paquete' : 'paquetes'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Fotos */}
      {viewingPhotos && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setViewingPhotos(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
              <h3 className="font-bold text-brand-blue text-lg flex items-center gap-2">
                <Package size={20} /> Fotos del Paquete {viewingPhotos.id}
              </h3>
              <button onClick={() => setViewingPhotos(null)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              {viewingPhotos.photos.length === 0 ? (
                <p className="text-center text-gray-500 py-12">No hay fotos disponibles para este paquete en Worldbox.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {viewingPhotos.photos.map((foto, index) => (
                    <div key={foto.id || index} className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={foto.url} alt={`Evidencia ${index + 1}`} className="w-full h-auto object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
