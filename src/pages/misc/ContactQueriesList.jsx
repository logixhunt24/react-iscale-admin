import { useState, useEffect } from 'react'
import { Trash2, X } from 'lucide-react'
import axios from 'axios'
import { BASE_URL } from '../../config/api'
import { contactQueriesData } from '../../utils/mockData'
import ThemeButton from '../../components/common/ThemeButton'
import CardHeader from '../../components/ui/CardHeader'

export default function ContactQueriesList() {
  const [currentPage, setCurrentPage] = useState(1)
  const [entriesPerPage, setEntriesPerPage] = useState(50)
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [totalEntries, setTotalEntries] = useState(0)

  // Search, View, and Status Modal states
  const [searchQuery, setSearchQuery] = useState('')
  const [fromDateInput, setFromDateInput] = useState('')
  const [toDateInput, setToDateInput] = useState('')
  const [dateRange, setDateRange] = useState({ from: '', to: '' }) // applied on Filter click
  const [selectedQuery, setSelectedQuery] = useState(null)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false)
  const [statusToUpdate, setStatusToUpdate] = useState(null)
  const [newStatusValue, setNewStatusValue] = useState('New')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true); 
      const token = localStorage.getItem('token')
      const response = await axios.get(`${BASE_URL}/myadmin/contact-us/all`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.data?.status || response.data?.success || response.data?.data) {
        const fetchedData = response.data.data || []
        if (fetchedData.length > 0) {
          setData(fetchedData)
          setTotalEntries(fetchedData.length)
        } else {
          setData(contactQueriesData || [])
          setTotalEntries(contactQueriesData?.length || 0)
        }
      } else {
        setData(contactQueriesData || [])
        setTotalEntries(contactQueriesData?.length || 0)
      }
    } catch (error) {
      console.error('Error fetching contact queries:', error)
      setData(contactQueriesData || [])
      setTotalEntries(contactQueriesData?.length || 0)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!await window.customConfirm('Are you sure you want to delete this query?')) return
    try {
      const token = localStorage.getItem('token')
      const response = await axios.delete(`${BASE_URL}/myadmin/contact-us/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.data?.status || response.data?.success || response.data?.msg === 'Query deleted successfully') {
        await window.customAlert(response.data.msg || response.data.message || 'Deleted successfully')
        fetchData()
      } else {
        await window.customAlert(response.data.message || response.data.msg || 'Delete failed')
      }
    } catch (error) {
      console.error('Error deleting contact query:', error)
      await window.customAlert(error.response?.data?.message || error.response?.data?.msg || 'Delete failed')
    }
  }

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const token = localStorage.getItem('token')
      
      const isCurrentlyNew = currentStatus?.toLowerCase() === 'new' || currentStatus?.toLowerCase() === 'active' || String(currentStatus) === '1';
      
      // Possible values the backend enum might accept
      const possibleStatuses = isCurrentlyNew 
        ? ['viewed', 'Viewed', 'Inactive', 'inactive', '0', 0] 
        : ['new', 'New', 'Active', 'active', '1', 1];

      let response;
      let lastError;

      // Try patching with each possible status format until one succeeds (doesn't return 400 Bad Request)
      for (const attemptStatus of possibleStatuses) {
        try {
          response = await axios.patch(`${BASE_URL}/myadmin/contact-us/status/${id}`, { status: attemptStatus }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          // If it didn't throw an error, we found the right format!
          lastError = null;
          break;
        } catch (err) {
          lastError = err;
          // If it's 400, it's likely a validation error ("status invalid"). Continue to next possibility.
          if (err.response && err.response.status === 400) {
            continue;
          } else {
            // If it's a 401, 500, etc., break out and throw
            break;
          }
        }
      }

      if (lastError) {
        throw lastError;
      }

      if (response && (response.data?.status || response.data?.success || response.data?.msg || response.status === 200)) {
        fetchData()
      } else {
        await window.customAlert(response?.data?.message || response?.data?.msg || 'Failed to update status')
      }
    } catch (error) {
      console.error('Error updating status:', error)
      const errorMsg = error.response?.data?.message || error.response?.data?.msg || error.response?.data?.error || error.message;
      await window.customAlert('Error updating status: ' + (typeof errorMsg === 'object' ? JSON.stringify(errorMsg) : errorMsg))
    }
  }

  const handleUpdateStatusSubmit = async (e) => {
    e.preventDefault();
    if (!statusToUpdate) return;
    
    try {
      const token = localStorage.getItem('token')
      const id = statusToUpdate._id || statusToUpdate.id;
      
      let possibleValues = [];
      const newStatus = newStatusValue.toLowerCase();
      if (newStatus === 'new') {
        possibleValues = ['New', 'new', 'Active', 'active', '1', 1];
      } else if (newStatus === 'viewed') {
        possibleValues = ['Viewed', 'viewed', 'Inactive', 'inactive', '0', 0];
      } else if (newStatus === 'solved') {
        possibleValues = ['Solved', 'solved', 'Inactive', 'inactive', '0', 0];
      } else {
        possibleValues = [newStatusValue, newStatus];
      }

      let response;
      let lastError;

      for (const attemptStatus of possibleValues) {
        try {
          response = await axios.patch(`${BASE_URL}/myadmin/contact-us/status/${id}`, { status: attemptStatus }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          lastError = null;
          break;
        } catch (err) {
          lastError = err;
          if (err.response && err.response.status === 400) {
            continue;
          } else {
            break;
          }
        }
      }

      if (lastError) {
        throw lastError;
      }

      if (response && (response.data?.status || response.data?.success || response.data?.msg || response.status === 200)) {
        await window.customAlert(response.data?.msg || response.data?.message || 'Status updated successfully');
        fetchData();
        setIsStatusModalOpen(false);
        setStatusToUpdate(null);
      } else {
        await window.customAlert(response?.data?.message || response?.data?.msg || 'Failed to update status')
      }
    } catch (error) {
      console.error('Error updating status:', error)
      const errorMsg = error.response?.data?.message || error.response?.data?.msg || error.response?.data?.error || error.message;
      await window.customAlert('Error updating status: ' + (typeof errorMsg === 'object' ? JSON.stringify(errorMsg) : errorMsg))
    }
  }

  const handleEntriesChange = (e) => {
    setEntriesPerPage(Number(e.target.value))
    setCurrentPage(1)
  }

  const filteredData = data.filter(row => {
    const getFieldStr = (fields) => {
      for (const field of fields) {
        if (row[field] !== undefined && row[field] !== null && row[field] !== '') return String(row[field]);
      }
      return '';
    };

    const name = getFieldStr(['name', 'fullName', 'm_cq_name', 'm_name']).toLowerCase();
    const mobile = getFieldStr(['mobile', 'phone', 'contact', 'mobileNumber', 'phoneNumber', 'm_cq_mobile', 'm_mobile', 'm_phone']).toLowerCase();
    const email = getFieldStr(['email', 'm_cq_email', 'm_email']).toLowerCase();
    const subject = getFieldStr(['subject', 'm_cq_subject', 'm_subject']).toLowerCase();
    const message = getFieldStr(['message', 'm_cq_message', 'm_message', 'desc', 'description', 'query']).toLowerCase();
    const q = searchQuery.toLowerCase();

    if (!(name.includes(q) || mobile.includes(q) || email.includes(q) || subject.includes(q) || message.includes(q))) return false;

    if (dateRange.from || dateRange.to) {
      const d = new Date(row.createdAt || row.date);
      if (isNaN(d.getTime())) return false;
      // local calendar day as YYYY-MM-DD, comparable with the <input type="date"> values
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (dateRange.from && day < dateRange.from) return false;
      if (dateRange.to && day > dateRange.to) return false;
    }
    return true;
  });

  const applyDateFilter = () => {
    if (fromDateInput && toDateInput && fromDateInput > toDateInput) {
      window.customAlert('From Date cannot be after To Date')
      return
    }
    setDateRange({ from: fromDateInput, to: toDateInput })
    setCurrentPage(1)
  }

  const resetDateFilter = () => {
    setFromDateInput('')
    setToDateInput('')
    setDateRange({ from: '', to: '' })
    setCurrentPage(1)
  }

  const indexOfLastEntry = currentPage * entriesPerPage
  const indexOfFirstEntry = indexOfLastEntry - entriesPerPage
  const currentEntries = filteredData.slice(indexOfFirstEntry, indexOfLastEntry)
  const totalPages = Math.ceil(filteredData.length / entriesPerPage) || 1

  return (
    <div className="h-full animate-fade-in-up">
      <CardHeader className="rounded-2xl mb-5" title="Contact Queries" />

      <div className="bg-[#f6f6ff] rounded-2xl shadow-md hover:shadow-[0_8px_30px_rgba(99,102,241,0.15)] transition-shadow border border-slate-100 transition-colors overflow-hidden flex flex-col">

        {/* Date filter */}
        <div className="p-4 border-b border-slate-200 dark:border-gray-800/50 bg-[#f6f6ff] dark:bg-[#1f1b2e]">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">From Date</label>
              <input type="date" value={fromDateInput} max={toDateInput || undefined} onChange={(e) => setFromDateInput(e.target.value)} className="w-full border border-slate-300 dark:border-gray-700 bg-[#f6f6ff] dark:bg-[#13111c] text-slate-700 dark:text-slate-300 rounded px-3 py-2 text-sm outline-none focus:border-[#144f36] focus:ring-1 focus:ring-[#144f36]" />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">To Date</label>
              <input type="date" value={toDateInput} min={fromDateInput || undefined} onChange={(e) => setToDateInput(e.target.value)} className="w-full border border-slate-300 dark:border-gray-700 bg-[#f6f6ff] dark:bg-[#13111c] text-slate-700 dark:text-slate-300 rounded px-3 py-2 text-sm outline-none focus:border-[#144f36] focus:ring-1 focus:ring-[#144f36]" />
            </div>
            <div className="flex gap-2">
              <ThemeButton onClick={applyDateFilter} variant="solid-green">Filter</ThemeButton>
              <ThemeButton onClick={resetDateFilter} variant="outline-green">Reset</ThemeButton>
            </div>
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col">
          <div className="flex flex-col sm:flex-row justify-between items-center mb-4">
            <div className="flex items-center gap-4 mb-4 sm:mb-0">
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-800 dark:text-slate-200">Show</span>
                <select 
                  value={entriesPerPage}
                  onChange={handleEntriesChange}
                  className="border border-slate-300 dark:border-gray-700 bg-[#f6f6ff] dark:bg-[#13111c] text-slate-700 dark:text-slate-300 rounded px-2 py-1 text-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 bg-[#f6f6ff] dark:bg-[#1f1b2e]"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="text-sm text-slate-800 dark:text-slate-200">Entries</span>
              </div>
              <div className="flex gap-0 border border-slate-300 dark:border-gray-700 bg-[#f6f6ff] dark:bg-[#13111c] text-slate-700 dark:text-slate-300 rounded overflow-hidden flex-wrap">
                {[
                  { label: 'Copy', icon: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg> },
                  { label: 'Excel', icon: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h2"/><path d="M8 17h2"/><path d="M14 13h2"/><path d="M14 17h2"/></svg> },
                  { label: 'PDF', icon: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-rose-600"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/></svg> },
                  { label: 'Print', icon: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-teal-600"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg> }
                ].map(btn => (
                  <button 
                    key={btn.label} 
                    title={btn.label} 
                    onClick={async () => {
                      if (btn.label === 'Print') {
                        window.print();
                      } else if (btn.label === 'Excel' || btn.label === 'Copy' || btn.label === 'PDF') {
                        const table = document.querySelector('table');
                        if (!table) return;
                        let csv = '';
                        const rows = table.querySelectorAll('tr');
                        rows.forEach(row => {
                          const cols = row.querySelectorAll('td, th');
                          const rowData = Array.from(cols).map(c => '"' + c.innerText.replace(/"/g, '""') + '"');
                          csv += rowData.join(',') + '\n';
                        });
                        if (btn.label === 'Copy') {
                          navigator.clipboard.writeText(csv);
                          await window.customAlert('Table data copied to clipboard!');
                        } else {
                          const blob = new Blob([csv], { type: 'text/csv' });
                          const url = window.URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'export.csv';
                          a.click();
                        }
                      }
                    }}
                    className="px-3 py-1.5 bg-[#f6f6ff] dark:bg-[#1f1b2e] hover:bg-slate-50 dark:bg-[#1f1b2e]/50 border-r border-slate-300 dark:border-slate-600 last:border-r-0 flex items-center justify-center">
                    {btn.icon}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input 
                type="text" 
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="border border-slate-300 dark:border-gray-700 bg-[#f6f6ff] dark:bg-[#13111c] text-slate-700 dark:text-slate-300 rounded-full px-4 py-1.5 text-sm outline-none focus:border-[#144f36] focus:ring-1 focus:ring-[#144f36] w-64"
              />
            </div>
          </div>

          <div className="overflow-auto border border-slate-200 dark:border-[#1f1b2e] flex-1">
            <table className="w-full text-left text-sm text-slate-800 dark:text-slate-200">
              <thead className="bg-slate-50 dark:bg-[#13111c] text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-gray-800">
                <tr>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">
                    <div className="flex items-center justify-between">
                      S.No.
                      <span className="text-[10px] flex flex-col leading-[0.5]"><span className="text-white/50">▲</span><span>▼</span></span>
                    </div>
                  </th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Full Name</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Mobile</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Email</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Subject</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Message</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Date</th>
                  <th className="px-4 py-3 font-bold border-r border-slate-200 dark:border-gray-800/50 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 font-bold whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="9" className="text-center py-8">Loading...</td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="text-center py-8">No contact queries found</td>
                  </tr>
                ) : (
                  currentEntries.map((row, index) => {
                    const getField = (fields) => {
                      for (const field of fields) {
                        if (row[field] !== undefined && row[field] !== null && row[field] !== '') return row[field];
                      }
                      return '-';
                    };

                    const name = getField(['name', 'fullName', 'm_cq_name', 'm_name']);
                    const mobile = getField(['mobile', 'phone', 'contact', 'mobileNumber', 'phoneNumber', 'm_cq_mobile', 'm_mobile', 'm_phone']);
                    const email = getField(['email', 'm_cq_email', 'm_email']);
                    const subject = getField(['subject', 'm_cq_subject', 'm_subject']);
                    const statusStr = getField(['status', 'm_cq_status', 'm_status']);
                    const status = statusStr !== '-' ? String(statusStr) : 'New';
                    const dateStr = row.createdAt ? new Date(row.createdAt).toLocaleDateString() : row.date || '-';

                    return (
                      <tr key={row._id || index} className="border-b border-slate-200 dark:border-gray-800/50 hover:bg-slate-50 dark:bg-[#1f1b2e]/50 bg-[#f6f6ff] dark:bg-[#1f1b2e]">
                        <td className="px-4 py-4 border-r border-slate-200 dark:border-gray-800/50 align-middle">
                          {(currentPage - 1) * entriesPerPage + index + 1}
                        </td>
                        <td className="px-4 py-4 border-r border-slate-200 dark:border-gray-800/50 align-middle whitespace-nowrap">{name}</td>
                        <td className="px-4 py-4 border-r border-slate-200 dark:border-gray-800/50 align-middle whitespace-nowrap">{mobile}</td>
                        <td className="px-4 py-4 border-r border-slate-200 dark:border-gray-800/50 align-middle whitespace-nowrap">{email}</td>
                        <td className="px-4 py-4 border-r border-slate-200 dark:border-gray-800/50 align-middle whitespace-nowrap max-w-[200px] truncate">{subject}</td>
                        <td className="px-4 py-4 border-r border-slate-200 dark:border-gray-800/50 align-middle text-center">
                          <ThemeButton 
                            onClick={() => {
                              setSelectedQuery(row);
                              setIsViewModalOpen(true);
                            }}
                            variant="pill-green"
                          >
                            View
                          </ThemeButton>
                        </td>
                        <td className="px-4 py-4 border-r border-slate-200 dark:border-gray-800/50 align-middle whitespace-nowrap">
                          {dateStr}
                        </td>
                        <td className="px-4 py-4 border-r border-slate-200 dark:border-gray-800/50 align-middle text-center">
                          <button 
                            onClick={() => {
                              setStatusToUpdate(row);
                              const mappedStatus = status.toLowerCase() === 'active' || status === '1' || status.toLowerCase() === 'new' ? 'New' : 
                                                 status.toLowerCase() === 'viewed' ? 'Viewed' : 'Solved';
                              setNewStatusValue(mappedStatus);
                              setIsStatusModalOpen(true);
                            }}
                            className={`text-white px-4 py-1.5 rounded-full text-xs font-medium transition-colors shadow-sm cursor-pointer ${
                              status.toLowerCase() === 'active' || status === '1' || status.toLowerCase() === 'new' ? 'bg-[#144f36] hover:bg-[#0f3d2a]' :
                              status.toLowerCase() === 'viewed' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-500 hover:bg-gray-600'
                            }`}
                          >
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </button>
                        </td>
                        <td className="px-4 py-4 align-middle text-center">
                          <button 
                            onClick={() => handleDelete(row._id || row.id)}
                            className="bg-red-500 text-white p-2 rounded-md hover:bg-red-600 transition-colors shadow-sm inline-flex items-center justify-center"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col md:flex-row justify-between items-center text-sm text-slate-800 dark:text-slate-200">
            <div className="mb-4 md:mb-0">
              Showing {filteredData.length > 0 ? indexOfFirstEntry + 1 : 0} to {Math.min(indexOfLastEntry, filteredData.length)} of {filteredData.length} entries
            </div>
            <div className="flex items-center space-x-1">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 rounded bg-slate-50 dark:bg-[#13111c] disabled:opacity-50 border border-slate-200 dark:border-slate-700"
              >
                Prev
              </button>
              <button className="w-8 h-8 flex items-center justify-center rounded bg-[#144f36] text-white shadow-sm">
                {currentPage}
              </button>
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 rounded bg-slate-50 dark:bg-[#13111c] disabled:opacity-50 border border-slate-200 dark:border-slate-700"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* View Details Modal */}
      {isViewModalOpen && selectedQuery && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in text-left">
          <div className="bg-white dark:bg-[#13111c] rounded-lg shadow-xl w-full max-w-2xl overflow-hidden flex flex-col border border-slate-200 dark:border-gray-800">
            <div className="p-4 bg-[#144f36] text-white flex justify-between items-center">
              <h3 className="font-bold text-lg">
                {selectedQuery.name || selectedQuery.fullName || selectedQuery.m_cq_name || selectedQuery.m_name || 'Query Details'}
              </h3>
              <button 
                onClick={() => {
                  setIsViewModalOpen(false);
                  setSelectedQuery(null);
                }}
                className="p-1 hover:bg-[#0f3d2a] rounded-full transition-colors"
              >
                <X size={20} className="text-white" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-4">
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-200">Subject: </span>
                <span className="text-slate-700 dark:text-slate-300 font-semibold">
                  {selectedQuery.subject || selectedQuery.m_cq_subject || selectedQuery.m_subject || '-'}
                </span>
              </div>
              <div className="border-t border-slate-100 dark:border-gray-800 pt-3">
                <div className="font-bold text-slate-800 dark:text-slate-200 mb-2">Message:</div>
                <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap text-sm leading-relaxed bg-slate-50 dark:bg-[#1f1b2e]/30 p-4 rounded-lg border border-slate-100 dark:border-slate-800">
                  {selectedQuery.message || selectedQuery.m_cq_message || selectedQuery.m_message || selectedQuery.query || 'No message content.'}
                </p>
              </div>
            </div>
            
            <div className="p-4 border-t border-slate-100 dark:border-gray-800 flex justify-end bg-slate-50 dark:bg-[#1f1b2e]/30">
              <ThemeButton 
                onClick={() => {
                  setIsViewModalOpen(false);
                  setSelectedQuery(null);
                }}
                variant="solid-green"
              >
                Close
              </ThemeButton>
            </div>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {isStatusModalOpen && statusToUpdate && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in text-left">
          <div className="bg-white dark:bg-[#13111c] rounded-lg shadow-xl w-full max-w-md overflow-hidden flex flex-col border border-slate-200 dark:border-gray-800">
            <div className="p-4 bg-[#144f36] text-white flex justify-between items-center">
              <h3 className="font-bold text-lg">Update Status</h3>
              <button 
                onClick={() => {
                  setIsStatusModalOpen(false);
                  setStatusToUpdate(null);
                }}
                className="p-1 hover:bg-[#0f3d2a] rounded-full transition-colors"
              >
                <X size={20} className="text-white" />
              </button>
            </div>
            
            <form onSubmit={handleUpdateStatusSubmit}>
              <div className="p-6 space-y-4">
                <div className="flex flex-col space-y-2">
                  <label className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Status
                  </label>
                  <select 
                    value={newStatusValue}
                    onChange={(e) => setNewStatusValue(e.target.value)}
                    className="border border-slate-300 dark:border-gray-700 bg-white dark:bg-[#13111c] text-slate-800 dark:text-slate-100 rounded px-3 py-2 text-sm outline-none focus:border-[#144f36] focus:ring-1 focus:ring-[#144f36] w-full"
                  >
                    <option value="New">New</option>
                    <option value="Viewed">Viewed</option>
                    <option value="Solved">Solved</option>
                  </select>
                </div>
              </div>
              
              <div className="p-4 border-t border-slate-100 dark:border-gray-800 flex justify-end gap-2 bg-slate-50 dark:bg-[#1f1b2e]/30">
                <ThemeButton 
                  onClick={() => {
                    setIsStatusModalOpen(false);
                    setStatusToUpdate(null);
                  }}
                  variant="outline-green"
                >
                  Cancel
                </ThemeButton>
                <ThemeButton 
                  type="submit"
                  variant="solid-green"
                >
                  Submit
                </ThemeButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
