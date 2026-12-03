import IconButton from '../../components/common/IconButton'
import { useState, useMemo, useEffect } from 'react'
import axios from 'axios'
import { BASE_URL } from '../../config/api'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, Trash2, Search, Download, Copy, FileSpreadsheet, FileText, Printer } from 'lucide-react'

export default function AnalyticsList() {
  const [currentPage, setCurrentPage] = useState(1)
  const [entriesPerPage, setEntriesPerPage] = useState(50)

  // Filter States
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [leadGenerate, setLeadGenerate] = useState('')
  const [searchName, setSearchName] = useState('')

  const [appliedFilters, setAppliedFilters] = useState({
    fromDate: '',
    toDate: '',
    leadGenerate: '',
    searchName: ''
  })
  
  const [templates, setTemplates] = useState([])
  const [forms, setForms] = useState([])
  const [total, setTotal] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const navigate = useNavigate()

  const authCfg = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })

  const filterParams = () => {
    const p = new URLSearchParams()
    if (appliedFilters.searchName) p.append('keyword', appliedFilters.searchName)
    if (appliedFilters.leadGenerate) p.append('lead_id', appliedFilters.leadGenerate)
    if (appliedFilters.fromDate) p.append('fromDate', appliedFilters.fromDate)
    if (appliedFilters.toDate) p.append('toDate', appliedFilters.toDate)
    return p
  }

  const toRow = (item) => ({
    _id: item._id,
    lead: item.data_lead_id?.m_lg_title || item.m_lg_title || 'Lead Data',
    name: item.data_name || 'N/A',
    mobile: item.data_mobile || 'N/A',
    email: item.data_email || 'N/A',
    whatsapp: item.data_whatsapp || 'N/A',
    date: new Date(item.createdAt).toLocaleDateString('en-GB').replaceAll('/', '-'),
  })

  // The lead forms that still exist, for the dropdown
  useEffect(() => {
    axios.get(`${BASE_URL}/myadmin/lead-generate/all?page=1&limit=1000`, authCfg())
      .then(res => setForms(res.data?.data || []))
      .catch(() => {})
  }, [])

  // One page of submissions, filtered and paged by the server
  useEffect(() => {
    const params = filterParams()
    params.append('page', currentPage)
    params.append('limit', entriesPerPage)
    axios.get(`${BASE_URL}/myadmin/data-analytics/all?${params.toString()}`, authCfg())
      .then(res => {
        if (res.data?.status) {
          setTemplates((res.data.data || []).map(toRow))
          setTotal(res.data.pagination?.totalRecords || 0)
        }
      })
      .catch(err => console.error('Failed to load lead data', err))
  }, [currentPage, entriesPerPage, appliedFilters, refreshKey])

  const currentTotal = total
  const TOTAL_PAGES = Math.ceil(currentTotal / entriesPerPage) || 1
  const startIndex = (currentPage - 1) * entriesPerPage
  const endIndex = startIndex + templates.length

  const currentData = useMemo(() => templates.map((t, i) => ({
    _id: t._id,
    id: startIndex + i + 1,
    sno: startIndex + i + 1,
    fullName: t.name,
    mobile: t.mobile,
    email: t.email,
    whatsapp: t.whatsapp,
    leadName: t.lead,
    createdAt: t.date,
  })), [templates, startIndex])

  const getPageNumbers = () => {
    let startPage = Math.max(1, currentPage - 2)
    let endPage = Math.min(TOTAL_PAGES, startPage + 4)
    if (endPage - startPage < 4) {
      startPage = Math.max(1, endPage - 4)
    }
    const pages = []
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i)
    }
    return pages
  }

  const handleSearch = () => {
    setAppliedFilters({ fromDate, toDate, leadGenerate, searchName })
    setCurrentPage(1)
  }

  const handleReset = () => {
    setFromDate('')
    setToDate('')
    setLeadGenerate('')
    setSearchName('')
    setAppliedFilters({
      fromDate: '',
      toDate: '',
      leadGenerate: '',
      searchName: ''
    })
    setCurrentPage(1)
  }

  const handleExport = async () => {
    let rows = []
    try {
      const params = filterParams()
      params.append('page', 1)
      params.append('limit', 100000)
      const res = await axios.get(`${BASE_URL}/myadmin/data-analytics/all?${params.toString()}`, authCfg())
      rows = (res.data?.data || []).map(toRow)
    } catch (err) {
      await window.customAlert('Failed to export')
      return
    }
    const headers = ['S.No.', 'Full Name', 'Mobile', 'WhatsApp Number', 'Email', 'Lead Generator', 'CreatedAt']
    const csvRows = [headers.join(',')]
    rows.forEach((template, i) => {
      const values = [
        i + 1,
        `"${template.name}"`,
        `"${template.mobile}"`,
        `"${template.whatsapp}"`,
        `"${template.email}"`,
        `"${template.lead}"`,
        template.date
      ]
      csvRows.push(values.join(','))
    })
    const csvContent = csvRows.join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', 'analytics_export.csv')
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleDelete = async (id) => {
    if (!await window.customConfirm('Are you sure you want to delete this record?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await axios.delete(`${BASE_URL}/myadmin/data-analytics/delete/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.status || res.status === 200 || res.status === 204) {
        setRefreshKey(k => k + 1);
      }
    } catch (err) {
      console.error("Failed to delete record", err);
      await window.customAlert("Failed to delete record");
    }
  };

  return (
    <div className="h-full animate-fade-in-up flex flex-col gap-4">
      {/* Top Header */}
      <div className="bg-[#144f36] dark:bg-[#0f3d2a] rounded-xl shadow-sm border border-[#144f36] p-4">
        <h2 className="text-lg font-bold text-white tracking-tight">Lead Generation List</h2>
      </div>

      {/* Filters */}
      <div className="bg-[#f6f6ff] dark:bg-[#1f1b2e] rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div>
            <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-2">From Date</label>
            <div className="relative">
              <input 
                type="date" 
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full border border-slate-300 dark:border-gray-700 bg-white dark:bg-[#13111c] text-slate-700 dark:text-slate-300 rounded px-3 py-2 text-sm outline-none focus:border-[#144f36] focus:ring-1 focus:ring-[#144f36]"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-2">To Date</label>
            <div className="relative">
              <input 
                type="date" 
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full border border-slate-300 dark:border-gray-700 bg-white dark:bg-[#13111c] text-slate-700 dark:text-slate-300 rounded px-3 py-2 text-sm outline-none focus:border-[#144f36] focus:ring-1 focus:ring-[#144f36]"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-2">Lead Generate</label>
            <select 
              value={leadGenerate}
              onChange={(e) => setLeadGenerate(e.target.value)}
              className="w-full border border-slate-300 dark:border-gray-700 rounded px-3 py-2 text-sm outline-none bg-white dark:bg-[#13111c] focus:border-[#144f36] focus:ring-1 focus:ring-[#144f36]"
            >
              <option value="">--Select Lead Generate--</option>
              {forms.map(form => <option key={form._id} value={form._id}>{form.m_lg_title}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
          <div>
            <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-2">Search</label>
            <input 
              type="text" 
              placeholder="Search name, mobile, WhatsApp no. or email"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full border border-slate-300 dark:border-gray-700 bg-white dark:bg-[#13111c] text-slate-700 dark:text-slate-300 rounded px-3 py-2 text-sm outline-none focus:border-[#144f36] focus:ring-1 focus:ring-[#144f36]"
            />
          </div>
          <div className="md:col-span-3 flex gap-3 pb-0">
            <button 
              onClick={handleSearch}
              className="bg-[#144f36] text-white px-6 py-2 rounded-full font-bold hover:bg-[#0f3d2a] transition-colors shadow-sm flex items-center justify-center"
            >
              Search / Filter
            </button>
            <button 
              onClick={handleReset}
              className="bg-white text-[#144f36] border border-[#144f36] px-6 py-2 rounded-full font-bold hover:bg-slate-50 transition-colors shadow-sm"
            >
              Reset
            </button>
            <button 
              onClick={handleExport}
              className="bg-white text-[#144f36] border border-[#144f36] px-6 py-2 rounded-full font-bold hover:bg-slate-50 transition-colors shadow-sm"
            >
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Table Data Box */}
      <div className="bg-[#f6f6ff] dark:bg-[#1f1b2e] rounded-xl shadow-sm border border-slate-200 flex flex-col flex-1 min-h-[300px]">
        <div className="p-4 flex items-center gap-4 border-b border-slate-200 dark:border-gray-800/50">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-700">Show</span>
            <select 
              value={entriesPerPage}
              onChange={async (e) => {
                setEntriesPerPage(Number(e.target.value))
                setCurrentPage(1)
              }}
              className="border border-slate-300 rounded px-2 py-1 text-sm outline-none focus:border-[#144f36]"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span className="text-sm text-slate-700">Entries</span>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={handleExport} className="p-1.5 border border-slate-200 rounded text-blue-600 hover:bg-blue-50 transition-colors"><Copy size={16} /></button>
            <button onClick={handleExport} className="p-1.5 border border-slate-200 rounded text-green-600 hover:bg-green-50 transition-colors"><FileSpreadsheet size={16} /></button>
            <button onClick={handleExport} className="p-1.5 border border-slate-200 rounded text-red-600 hover:bg-red-50 transition-colors"><FileText size={16} /></button>
            <button onClick={() => window.print()} className="p-1.5 border border-slate-200 rounded text-teal-600 hover:bg-teal-50 transition-colors"><Printer size={16} /></button>
          </div>
        </div>
        
        <div className="p-4 flex-1 flex flex-col min-h-0">
          <div className="overflow-auto border border-slate-200 dark:border-[#1f1b2e] flex-1 rounded-t-lg">
            <table className="w-full text-left text-sm text-slate-800 dark:text-slate-200">
              <thead className="bg-[#1e405a] text-white border-b border-slate-200 dark:border-gray-800">
                <tr>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">S.No.</th>
                                    <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Full Name</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Mobile</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">WhatsApp Number</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Email</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Lead Generator</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">CreatedAt</th>
                  <th className="px-4 py-3 font-bold whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody>
                {currentData.length > 0 ? currentData.map((row) => (
                  <tr key={row.id} className={`border-b border-slate-200 dark:border-gray-800/50 hover:bg-slate-50 dark:bg-[#1f1b2e]/50 bg-white dark:bg-[#1f1b2e]`}>
                    <td className="px-4 py-3 border-r border-slate-200 dark:border-gray-800/50 align-middle">{row.sno}</td>
                    <td className="px-4 py-3 border-r border-slate-200 dark:border-gray-800/50 align-middle">{row.fullName}</td>
                    <td className="px-4 py-3 border-r border-slate-200 dark:border-gray-800/50 align-middle">{row.mobile}</td>
                    <td className="px-4 py-3 border-r border-slate-200 dark:border-gray-800/50 align-middle">{row.whatsapp}</td>
                    <td className="px-4 py-3 border-r border-slate-200 dark:border-gray-800/50 align-middle">{row.email}</td>
                    <td className="px-4 py-3 border-r border-slate-200 dark:border-gray-800/50 align-middle">{row.leadName}</td>
                    <td className="px-4 py-3 border-r border-slate-200 dark:border-gray-800/50 align-middle">{row.createdAt}</td>
                    <td className="px-4 py-3 align-middle">
                      <div className="flex gap-2">
                        <Link 
                          to={`/analytics/details/${row._id}`}
                          className="inline-block bg-[#144f36] text-white p-1.5 rounded hover:bg-[#0f3d2a] transition-colors shadow-sm" 
                          title="View"
                        >
                          <Eye size={14} />
                        </Link>
                        <button 
                          onClick={() => handleDelete(row._id)}
                          className="bg-red-600 text-white p-1.5 rounded hover:bg-red-700 transition-colors shadow-sm" 
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center text-slate-500">No results found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pagination Box */}
      {currentData.length > 0 && (
        <div className="bg-[#f6f6ff] dark:bg-[#1f1b2e] rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex flex-col md:flex-row justify-between items-center text-sm text-slate-800 dark:text-slate-200">
            <div className="mb-4 md:mb-0">
              Showing {startIndex + 1} to {endIndex} of {currentTotal} entries
            </div>
            <div className="flex items-center space-x-1">
              <button 
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-3 py-1 bg-white dark:bg-[#1f1b2e] border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                «
              </button>
              {getPageNumbers().map(pageNum => (
                <button 
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`px-3 py-1 border ${currentPage === pageNum ? 'bg-[#144f36] text-white border-[#144f36]' : 'bg-white dark:bg-[#1f1b2e] border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  {pageNum}
                </button>
              ))}
              <button 
                onClick={() => setCurrentPage(TOTAL_PAGES)}
                disabled={currentPage === TOTAL_PAGES}
                className="px-3 py-1 bg-white dark:bg-[#1f1b2e] border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                »
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
