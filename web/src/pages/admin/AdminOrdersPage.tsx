import { ChevronDown, Search, CheckSquare, Square } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { ordersApi } from '@/api/orders'
import LoadingSpinner from '@/components/LoadingSpinner'
import Pagination from '@/components/Pagination'
import type { Order, OrdersQueryParams, BatchUpdateOrderStatusResponse } from '@/types'

const STATUS_OPTIONS = ['new', 'in-progress', 'done', 'cancelled']

const STATUS_COLORS: Record<string, string> = {
  new: 'badge-warning',
  'in-progress': 'badge-info',
  done: 'badge-success',
  cancelled: 'badge-danger',
}

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  'in-progress': 'In Progress',
  done: 'Done',
  cancelled: 'Cancelled',
}

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  message: string
  count: number
  targetStatus: string
  onConfirm: () => void
  onCancel: () => void
  isLoading: boolean
}

function ConfirmDialog({
  isOpen,
  title,
  message,
  count,
  targetStatus,
  onConfirm,
  onCancel,
  isLoading,
}: ConfirmDialogProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 overflow-hidden">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
          <p className="text-gray-600 mb-4">
            {message}
          </p>
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Selected orders:</span>
              <span className="font-semibold text-gray-900">{count}</span>
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-gray-600">Target status:</span>
              <span className={`badge ${STATUS_COLORS[targetStatus] || 'badge-default'}`}>
                {STATUS_LABELS[targetStatus] || targetStatus}
              </span>
            </div>
          </div>
        </div>
        <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="btn-secondary px-4 py-2"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="btn-primary px-4 py-2"
          >
            {isLoading ? 'Processing...' : 'Confirm'}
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
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set())
  const [batchTargetStatus, setBatchTargetStatus] = useState<string>('')
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', params],
    queryFn: () => ordersApi.getAdminOrders(params),
  })

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      ordersApi.updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      setUpdatingOrderId(null)
      toast.success('Order status updated!')
    },
    onError: () => {
      toast.error('Failed to update order status')
      setUpdatingOrderId(null)
    },
  })

  const batchUpdateMutation = useMutation({
    mutationFn: ({ orderIds, status }: { orderIds: string[]; status: string }) =>
      ordersApi.batchUpdateOrderStatus({ order_ids: orderIds, status }),
    onSuccess: (result: BatchUpdateOrderStatusResponse) => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      setSelectedOrders(new Set())
      setShowConfirmDialog(false)
      setBatchTargetStatus('')

      if (result.failed > 0) {
        toast.error(
          `Updated ${result.updated} orders, ${result.failed} failed`
        )
      } else {
        toast.success(
          `Successfully updated ${result.updated} orders!`
        )
      }
    },
    onError: () => {
      toast.error('Failed to batch update order status')
      setShowConfirmDialog(false)
    },
  })

  const handleSearch = () => {
    setParams((p) => ({ ...p, code: searchCode || undefined, page: 1 }))
  }

  const handleStatusChange = (order: Order, newStatus: string) => {
    if (newStatus === order.status) return
    setUpdatingOrderId(order.id)
    updateStatusMutation.mutate({ id: order.id, status: newStatus })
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

  const handleBatchAction = (status: string) => {
    if (selectedOrders.size === 0) {
      toast.error('Please select at least one order')
      return
    }
    if (!status) return

    setBatchTargetStatus(status)
    setShowConfirmDialog(true)
  }

  const confirmBatchUpdate = () => {
    batchUpdateMutation.mutate({
      orderIds: Array.from(selectedOrders),
      status: batchTargetStatus,
    })
  }

  const cancelBatchUpdate = () => {
    setShowConfirmDialog(false)
    setBatchTargetStatus('')
  }

  const allSelected = data?.items?.length
    ? data.items.every((item) => selectedOrders.has(item.id))
    : false
  const someSelected = data?.items?.length
    ? data.items.some((item) => selectedOrders.has(item.id))
    : false

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          {data && (
            <p className="text-sm text-gray-500">{data.pagination.total} total orders</p>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-5 items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by order code..."
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="input pl-9"
          />
        </div>
        <select
          value={params.status || ''}
          onChange={(e) =>
            setParams((p) => ({
              ...p,
              status: e.target.value || undefined,
              page: 1,
            }))
          }
          className="input w-44"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <button onClick={handleSearch} className="btn-primary">
          Search
        </button>
      </div>

      {/* Batch Actions Bar */}
      {selectedOrders.size > 0 && (
        <div className="bg-primary-50 border border-primary-200 rounded-lg p-4 mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-primary-700">
              {selectedOrders.size} order(s) selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Update status to:</span>
            <select
              value=""
              onChange={(e) => handleBatchAction(e.target.value)}
              className="input w-44"
            >
              <option value="">Select status...</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <button
              onClick={() => setSelectedOrders(new Set())}
              className="btn-secondary px-3 py-1.5 text-sm"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <LoadingSpinner className="py-16" />
      ) : !data?.items?.length ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-500">
          <p className="font-medium">No orders found</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-4 py-3">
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
                  Order Code
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Customer
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Items
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Total
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Date
                </th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">
                  Status
                </th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">
                  Actions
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
                    {order.lines?.length || 0} items
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    ${order.total_price?.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(order.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`badge ${STATUS_COLORS[order.status] || 'badge-default'}`}
                    >
                      {STATUS_LABELS[order.status] || order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="relative inline-block">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order, e.target.value)
                        }
                        disabled={updatingOrderId === order.id}
                        className="appearance-none bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-sm pr-8 text-gray-700 cursor-pointer hover:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:opacity-50"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {data.pagination && (
            <div className="px-4 pb-4">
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
        title="Confirm Batch Update"
        message="Are you sure you want to update the status of the selected orders? This action cannot be undone."
        count={selectedOrders.size}
        targetStatus={batchTargetStatus}
        onConfirm={confirmBatchUpdate}
        onCancel={cancelBatchUpdate}
        isLoading={batchUpdateMutation.isPending}
      />
    </div>
  )
}
