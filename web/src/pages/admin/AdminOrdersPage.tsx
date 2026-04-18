import { ChevronDown, Search, CheckSquare, Square, Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { ordersApi } from '@/api/orders'
import LoadingSpinner from '@/components/LoadingSpinner'
import Pagination from '@/components/Pagination'
import type { Order, OrdersQueryParams, BatchUpdateOrderStatusResponse, BatchUpdateOrderStatusRequest } from '@/types'

const STATUS_OPTIONS = ['new', 'in-progress', 'done', 'cancelled']
const PAYMENT_STATUS_OPTIONS = ['pending', 'paid', 'refunded']
const SHIPPING_STATUS_OPTIONS = ['pending', 'processing', 'shipped', 'delivered', 'returned']

const STATUS_COLORS: Record<string, string> = {
  new: 'badge-warning',
  'in-progress': 'badge-info',
  done: 'badge-success',
  cancelled: 'badge-danger',
}

const PAYMENT_STATUS_COLORS: Record<string, string> = {
  pending: 'badge-warning',
  paid: 'badge-success',
  refunded: 'badge-danger',
}

const SHIPPING_STATUS_COLORS: Record<string, string> = {
  pending: 'badge-warning',
  processing: 'badge-info',
  shipped: 'badge-primary',
  delivered: 'badge-success',
  returned: 'badge-danger',
}

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  'in-progress': 'In Progress',
  done: 'Done',
  cancelled: 'Cancelled',
}

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: '待支付',
  paid: '已支付',
  refunded: '已退款',
}

const SHIPPING_STATUS_LABELS: Record<string, string> = {
  pending: '待发货',
  processing: '备货中',
  shipped: '已发货',
  delivered: '已送达',
  returned: '已退货',
}

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  count: number
  updates: Partial<BatchUpdateOrderStatusRequest>
  onConfirm: () => void
  onCancel: () => void
  isLoading: boolean
}

function ConfirmDialog({
  isOpen,
  title,
  count,
  updates,
  onConfirm,
  onCancel,
  isLoading,
}: ConfirmDialogProps) {
  if (!isOpen) return null

  const getStatusDisplay = (key: string, value: string) => {
    let colors: Record<string, string> = {}
    let labels: Record<string, string> = {}
    
    if (key === 'status') {
      colors = STATUS_COLORS
      labels = STATUS_LABELS
    } else if (key === 'payment_status') {
      colors = PAYMENT_STATUS_COLORS
      labels = PAYMENT_STATUS_LABELS
    } else if (key === 'shipping_status') {
      colors = SHIPPING_STATUS_COLORS
      labels = SHIPPING_STATUS_LABELS
    }
    
    const label = labels[value] || value
    const color = colors[value] || 'badge-default'
    
    return { label, color }
  }

  const getStatusKeyLabel = (key: string) => {
    if (key === 'status') return '订单状态'
    if (key === 'payment_status') return '支付状态'
    if (key === 'shipping_status') return '配送状态'
    return key
  }

  const activeUpdates = [
    { key: 'status', value: updates.status },
    { key: 'payment_status', value: updates.payment_status },
    { key: 'shipping_status', value: updates.shipping_status },
  ].filter(u => u.value)

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 overflow-hidden">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
          <p className="text-gray-600 mb-4">
            确认要对选中的订单执行以下批量操作吗？
          </p>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-gray-600">选中订单数：</span>
              <span className="font-semibold text-gray-900 text-lg">{count}</span>
            </div>
            
            <div className="border-t border-gray-200 pt-3">
              <p className="text-sm text-gray-500 mb-2">将更新为：</p>
              <div className="space-y-2">
                {activeUpdates.map(({ key, value }) => {
                  const { label, color } = getStatusDisplay(key, value!)
                  return (
                    <div key={key} className="flex items-center justify-between">
                      <span className="text-gray-600">{getStatusKeyLabel(key)}：</span>
                      <span className={`badge ${color}`}>{label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
        
        <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="btn-secondary px-4 py-2"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="btn-primary px-6 py-2 flex items-center gap-2"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isLoading ? '处理中...' : '确认执行'}
          </button>
        </div>
      </div>
    </div>
  )
}

interface ResultDialogProps {
  isOpen: boolean
  result: BatchUpdateOrderStatusResponse | null
  onClose: () => void
}

function ResultDialog({ isOpen, result, onClose }: ResultDialogProps) {
  if (!isOpen || !result) return null

  const hasSuccess = result.updated > 0
  const hasFailed = result.failed > 0

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 overflow-hidden">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            {hasSuccess && !hasFailed ? (
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
            ) : hasFailed && !hasSuccess ? (
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-yellow-600" />
              </div>
            )}
            <h3 className="text-lg font-semibold text-gray-900">
              批量操作完成
            </h3>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <span className="text-gray-700">成功更新</span>
              </div>
              <span className="font-semibold text-green-700">{result.updated} 笔</span>
            </div>
            
            {hasFailed && (
              <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-red-600" />
                  <span className="text-gray-700">更新失败</span>
                </div>
                <span className="font-semibold text-red-700">{result.failed} 笔</span>
              </div>
            )}
            
            {result.failed_ids && result.failed_ids.length > 0 && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500 mb-2">失败的订单 ID：</p>
                <div className="flex flex-wrap gap-1">
                  {result.failed_ids.map((id) => (
                    <span key={id} className="text-xs bg-white border border-gray-200 rounded px-2 py-1 text-gray-600">
                      {id.slice(0, 8)}...
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className="bg-gray-50 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="btn-primary px-6 py-2"
          >
            知道了
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AdminOrdersPage() {
  const queryClient = useQueryClient()
  const [params, setParams] = useState<OrdersQueryParams>({ page: 1, limit: 20 })
  const [searchCode, setSearchCode] = useState('')
  const [filterPaymentStatus, setFilterPaymentStatus] = useState('')
  const [filterShippingStatus, setFilterShippingStatus] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set())
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [showResultDialog, setShowResultDialog] = useState(false)
  const [batchUpdates, setBatchUpdates] = useState<Partial<BatchUpdateOrderStatusRequest>>({})
  const [lastResult, setLastResult] = useState<BatchUpdateOrderStatusResponse | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', params],
    queryFn: () => ordersApi.getAdminOrders(params),
  })

  const batchUpdateMutation = useMutation({
    mutationFn: (data: BatchUpdateOrderStatusRequest) =>
      ordersApi.batchUpdateOrderStatus(data),
    onSuccess: (result: BatchUpdateOrderStatusResponse) => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      setSelectedOrders(new Set())
      setShowConfirmDialog(false)
      setBatchUpdates({})
      setLastResult(result)
      setShowResultDialog(true)
    },
    onError: () => {
      toast.error('批量操作失败，请稍后重试')
      setShowConfirmDialog(false)
    },
  })

  const handleSearch = () => {
    setParams((p) => ({
      ...p,
      code: searchCode || undefined,
      status: filterStatus || undefined,
      payment_status: filterPaymentStatus || undefined,
      shipping_status: filterShippingStatus || undefined,
      page: 1,
    }))
  }

  const toggleOrderSelection = (orderId: string) => {
    const newSelected = new Set(selectedOrders)
    if (newSelected.has(orderId)) {
      newSelected.delete(orderId)
    } else {
      newSelected.add(orderId)
    }
    setSelectedOrders(newSelected)
  }

  const toggleSelectAll = () => {
    if (!data?.items?.length) return

    const allSelected = data.items.every((item) => selectedOrders.has(item.id))
    if (allSelected) {
      setSelectedOrders(new Set())
    } else {
      setSelectedOrders(new Set(data.items.map((item) => item.id)))
    }
  }

  const handleBatchAction = (type: 'status' | 'payment_status' | 'shipping_status', value: string) => {
    if (selectedOrders.size === 0) {
      toast.error('请先选择至少一个订单')
      return
    }
    if (!value) return

    setBatchUpdates({
      order_ids: Array.from(selectedOrders),
      [type]: value,
    })
    setShowConfirmDialog(true)
  }

  const confirmBatchUpdate = () => {
    if (Object.keys(batchUpdates).length === 0) return
    
    const request: BatchUpdateOrderStatusRequest = {
      order_ids: batchUpdates.order_ids || [],
    }
    if (batchUpdates.status) request.status = batchUpdates.status
    if (batchUpdates.payment_status) request.payment_status = batchUpdates.payment_status
    if (batchUpdates.shipping_status) request.shipping_status = batchUpdates.shipping_status
    
    batchUpdateMutation.mutate(request)
  }

  const cancelBatchUpdate = () => {
    setShowConfirmDialog(false)
    setBatchUpdates({})
  }

  const closeResultDialog = () => {
    setShowResultDialog(false)
    setLastResult(null)
  }

  const allSelected = data?.items?.length
    ? data.items.every((item) => selectedOrders.has(item.id))
    : false
  const someSelected = data?.items?.length
    ? data.items.some((item) => selectedOrders.has(item.id))
    : false

  const selectedOrderDetails = useMemo(() => {
    if (!data?.items) return []
    return data.items.filter(item => selectedOrders.has(item.id))
  }, [data?.items, selectedOrders])

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">订单管理</h1>
          {data && (
            <p className="text-sm text-gray-500">共 {data.pagination.total} 笔订单</p>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-5">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-48 max-w-sm">
            <label className="block text-sm font-medium text-gray-600 mb-1">订单编号</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="搜索订单编号..."
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="input pl-9 w-full"
              />
            </div>
          </div>
          
          <div className="w-40">
            <label className="block text-sm font-medium text-gray-600 mb-1">订单状态</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="input w-full"
            >
              <option value="">全部状态</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          
          <div className="w-36">
            <label className="block text-sm font-medium text-gray-600 mb-1">
              <span className="text-amber-600">●</span> 支付状态
            </label>
            <select
              value={filterPaymentStatus}
              onChange={(e) => setFilterPaymentStatus(e.target.value)}
              className="input w-full"
            >
              <option value="">全部</option>
              {PAYMENT_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {PAYMENT_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          
          <div className="w-36">
            <label className="block text-sm font-medium text-gray-600 mb-1">
              <span className="text-blue-600">●</span> 配送状态
            </label>
            <select
              value={filterShippingStatus}
              onChange={(e) => setFilterShippingStatus(e.target.value)}
              className="input w-full"
            >
              <option value="">全部</option>
              {SHIPPING_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {SHIPPING_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          
          <button onClick={handleSearch} className="btn-primary px-6">
            筛选
          </button>
          
          {(filterStatus || filterPaymentStatus || filterShippingStatus || searchCode) && (
            <button
              onClick={() => {
                setFilterStatus('')
                setFilterPaymentStatus('')
                setFilterShippingStatus('')
                setSearchCode('')
                setParams({ page: 1, limit: 20 })
              }}
              className="btn-secondary px-4"
            >
              清除条件
            </button>
          )}
        </div>
      </div>

      {/* Batch Actions Bar */}
      {selectedOrders.size > 0 && (
        <div className="bg-primary-50 border border-primary-200 rounded-lg p-4 mb-5 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-primary-600" />
                <span className="font-medium text-primary-700">
                  已选择 <span className="text-lg">{selectedOrders.size}</span> 笔订单
                </span>
              </div>
              
              {/* 统计信息 */}
              <div className="h-6 w-px bg-primary-300" />
              <div className="flex items-center gap-3 text-sm">
                <span className="text-gray-600">
                  其中待支付：<span className="font-medium text-amber-600">
                    {selectedOrderDetails.filter(o => o.payment_status === 'pending').length}
                  </span> 笔
                </span>
                <span className="text-gray-600">
                  待发货：<span className="font-medium text-blue-600">
                    {selectedOrderDetails.filter(o => o.shipping_status === 'pending').length}
                  </span> 笔
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">批量修改</span>
                
                <div className="relative inline-block">
                  <select
                    value=""
                    onChange={(e) => {
                      const value = e.target.value
                      if (value) {
                        handleBatchAction('payment_status', value)
                        e.target.value = ''
                      }
                    }}
                    className="appearance-none bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 text-sm pr-8 text-amber-700 cursor-pointer hover:bg-amber-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    <option value="" disabled>支付状态 →</option>
                    {PAYMENT_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {PAYMENT_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-amber-500 pointer-events-none" />
                </div>
                
                <div className="relative inline-block">
                  <select
                    value=""
                    onChange={(e) => {
                      const value = e.target.value
                      if (value) {
                        handleBatchAction('shipping_status', value)
                        e.target.value = ''
                      }
                    }}
                    className="appearance-none bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5 text-sm pr-8 text-blue-700 cursor-pointer hover:bg-blue-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="" disabled>配送状态 →</option>
                    {SHIPPING_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {SHIPPING_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-500 pointer-events-none" />
                </div>
                
                <div className="relative inline-block">
                  <select
                    value=""
                    onChange={(e) => {
                      const value = e.target.value
                      if (value) {
                        handleBatchAction('status', value)
                        e.target.value = ''
                      }
                    }}
                    className="appearance-none bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-sm pr-8 text-gray-700 cursor-pointer hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-500"
                  >
                    <option value="" disabled>订单状态 →</option>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-500 pointer-events-none" />
                </div>
              </div>
              
              <button
                onClick={() => setSelectedOrders(new Set())}
                className="btn-secondary px-3 py-1.5 text-sm"
              >
                取消选择
              </button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <LoadingSpinner className="py-16" />
      ) : !data?.items?.length ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-500">
          <p className="font-medium mb-2">没有找到匹配的订单</p>
          <p className="text-sm">尝试调整筛选条件</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-4 py-3 w-12">
                  <button
                    onClick={toggleSelectAll}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {allSelected ? (
                      <CheckSquare className="h-5 w-5 text-primary-600" />
                    ) : someSelected ? (
                      <CheckSquare className="h-5 w-5 text-primary-400 opacity-60" />
                    ) : (
                      <Square className="h-5 w-5" />
                    )}
                  </button>
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  订单编号
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  客户
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  商品数
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  金额
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  下单时间
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  <span className="text-amber-600">●</span> 支付
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  <span className="text-blue-600">●</span> 配送
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  状态
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((order) => (
                <tr
                  key={order.id}
                  className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${selectedOrders.has(order.id) ? 'bg-primary-50' : ''}`}
                >
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleOrderSelection(order.id)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {selectedOrders.has(order.id) ? (
                        <CheckSquare className="h-5 w-5 text-primary-600" />
                      ) : (
                        <Square className="h-5 w-5" />
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/orders/${order.id}`}
                      className="font-mono font-medium text-primary-600 hover:text-primary-700"
                    >
                      #{order.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {order.user?.email || '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {order.lines?.length || 0} 件
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    ¥{order.total_price?.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(order.created_at).toLocaleDateString('zh-CN', {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`badge ${PAYMENT_STATUS_COLORS[order.payment_status] || 'badge-default'}`}
                    >
                      {PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`badge ${SHIPPING_STATUS_COLORS[order.shipping_status] || 'badge-default'}`}
                    >
                      {SHIPPING_STATUS_LABELS[order.shipping_status] || order.shipping_status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`badge ${STATUS_COLORS[order.status] || 'badge-default'}`}
                    >
                      {STATUS_LABELS[order.status] || order.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {data.pagination && (
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
              <span className="text-sm text-gray-500">
                显示 {(data.pagination.page - 1) * data.pagination.limit + 1} - 
                {Math.min(data.pagination.page * data.pagination.limit, data.pagination.total)} 条，
                共 {data.pagination.total} 条
              </span>
              <Pagination
                pagination={data.pagination}
                onPageChange={(page) => setParams((p) => ({ ...p, page }))}
              />
            </div>
          )}
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={showConfirmDialog}
        title="确认批量操作"
        count={selectedOrders.size}
        updates={batchUpdates}
        onConfirm={confirmBatchUpdate}
        onCancel={cancelBatchUpdate}
        isLoading={batchUpdateMutation.isPending}
      />

      {/* Result Dialog */}
      <ResultDialog
        isOpen={showResultDialog}
        result={lastResult}
        onClose={closeResultDialog}
      />
    </div>
  )
}
