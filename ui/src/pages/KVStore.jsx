import React, { useState, useEffect, useCallback, useRef } from 'react';
import { QueryClient, QueryClientProvider, useQuery, useMutation } from 'react-query';
import Chart from 'chart.js/auto';
import { Line } from "react-chartjs-2";
import 'chartjs-adapter-moment';
import moment from 'moment';
import { Capacitor } from '@capacitor/core';
import { mobileDatabase } from '../services/mobileDatabase';

import './KeyValueForm.css';
const chartOptions = {
  scales: {
    x: {
      type: 'time',
      ticks: {
        source: 'auto',
        maxRotation: 45,
        minRotation: 45,
        maxTicksLimit: 6,
        autoSkip: true,
        autoSkipPadding: 10,
        includeBounds: false,
        font: {
          size: 10
        }
      },
      time: {
        unit: 'day',
        displayFormats: {
          millisecond: 'HH:mm:ss',
          second: 'HH:mm:ss',
          minute: 'HH:mm',
          hour: 'DD MMM HH:mm',
          day: 'DD MMM',
          week: 'DD MMM',
          month: 'MMM YYYY',
          quarter: 'MMM YYYY',
          year: 'YYYY'
        },
        tooltipFormat: 'DD MMM YYYY HH:mm'
      },
      adapters: {
        date: {
          locale: 'enUS',
        },
      },
    },
    y: {
      beginAtZero: true,
      ticks: {
        font: {
          size: 10
        }
      }
    }
  },
  plugins: {
    legend: { 
      display: false 
    },
    tooltip: {
      mode: 'index',
      intersect: false,
    }
  },
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    mode: 'nearest',
    axis: 'x',
    intersect: false
  }
}
export const useGetWithFilter = (filter) => {
  return useQuery('keyValuePairs', async () => {
    // Check if running as native app
    if (Capacitor.isNativePlatform()) {
      // Add retry logic for mobile database initialization
      let retries = 3;
      let delay = 500; // Start with 500ms delay
      
      while (retries > 0) {
        try {
          // Use mobile database
          const data = await mobileDatabase.getAllEntries();
          
          // If we get data, return it
          if (data && (Array.isArray(data) || (data.data && Array.isArray(data.data)))) {
            return data;
          } else {
            throw new Error('Database not ready or returned invalid data');
          }
        } catch (error) {
          console.log(`GetWithFilter query attempt failed, ${retries - 1} retries left:`, error);
          retries--;
          
          if (retries === 0) {
            // Last attempt failed, return empty array
            console.log('GetWithFilter query failed after all retries, returning empty array');
            return [];
          }
          
          // Wait before retrying
          const currentDelay = delay;
          await new Promise(resolve => setTimeout(resolve, currentDelay));
          delay *= 2; // Double the delay for next retry
        }
      }
    } else {
      // Use server API
      const response = await fetch('/store');
      const data = await response.json();
      return data;
    }
  }, {
    // Add query options for better retry behavior
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 30000, // Cache for 30 seconds
    cacheTime: 60000, // Keep in cache for 1 minute
  });
};

export const useGetKeyCounts = () => {
  return useQuery('keyCounts', async () => {
    // Check if running as native app
    if (Capacitor.isNativePlatform()) {
      // Add retry logic for mobile database initialization
      let retries = 3;
      let delay = 500; // Start with 500ms delay
      
      while (retries > 0) {
        try {
          // Use mobile database to get all entries and count keys
          const data = await mobileDatabase.getAllEntries();
          
          // If we get data, proceed with counting
          if (data && Array.isArray(data)) {
            const keyCounts = {};
            
            data.forEach(entry => {
              if (entry && entry.key) {
                keyCounts[entry.key] = (keyCounts[entry.key] || 0) + 1;
              }
            });
            
            // Convert to array format expected by the component
            return Object.entries(keyCounts).map(([key, count]) => ({ key, count }));
          } else {
            throw new Error('Database not ready or returned invalid data');
          }
        } catch (error) {
          console.log(`KeyCounts query attempt failed, ${retries - 1} retries left:`, error);
          retries--;
          
          if (retries === 0) {
            // Last attempt failed, return empty array
            console.log('KeyCounts query failed after all retries, returning empty array');
            return [];
          }
          
          // Wait before retrying
          const currentDelay = delay;
          await new Promise(resolve => setTimeout(resolve, currentDelay));
          delay *= 2; // Double the delay for next retry
        }
      }
    } else {
      // Use server API
      const response = await fetch('/keys/count');
      const data = await response.json();
      return data.keyCounts;
    }
  }, {
    // Add query options for better retry behavior
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 30000, // Cache for 30 seconds
    cacheTime: 60000, // Keep in cache for 1 minute
  });
};

const formatDate = (dateVal) => {
  const date = new Date(dateVal);
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const hours = date.getHours();
  const minutes = date.getMinutes();
  
  return `${day}.${month} ${hours}:${minutes.toString().padStart(2, '0')}`;
}

const defaultNumRecords = 50

export function KeyValueForm({ dataPredefined = null, onSubmitTest = null }) {
  const [state, setState] = useState([]);
  const [filterValues, setFilterValues] = useState([]);
  const [groupFilterValues, setGroupFilterValues] = useState([]);
  const [value, setValue] = useState('');
  const [toast, setToast] = useState({ message: '', type: '', show: false });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filter, setFilter] = useState({
    filter: '',
    numRecords: defaultNumRecords
  });
  const [chartData, setChartData] = useState(null);
  const [exportVisible, setExportVisible] = useState(false);
  const [datePeriod, setDatePeriod] = useState('all');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);

  const keyInputRef = useRef(null);
  const valueInputRef = useRef(null);
  const paginationRef = useRef(null);
  const clickTimerRef = useRef(null);
  const clickCountRef = useRef(0);

  const keyCountsQuery = useGetKeyCounts();
  const queryClient = new QueryClient();

  const handleDoubleClick = (buttonValue) => {
    // Set the key and value for the new entry - use buttonValue directly as the key
    setFilter({ filter: buttonValue, numRecords: defaultNumRecords, key: buttonValue });
    setValue('1');
    
    // Create a custom mutation call with the exact buttonValue as key
    const customMutate = async () => {
      let storeValue = '1'; // Always use '1' for double-click
      
      // Check if running as native app
      if (Capacitor.isNativePlatform()) {
        // Use mobile database with exact buttonValue
        return await mobileDatabase.addEntry(buttonValue, storeValue);
      } else {
        // Use server API with exact buttonValue
        const response = await fetch(`/store/${buttonValue}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ value: storeValue })
        });
        const data = await response.json();
        return data;
      }
    };
    
    // Execute the custom mutation
    customMutate().then((data) => {
      console.log('Double-click save success:', data);
      showToast(data.message);
      // Clear the key after successful save
      const newFilter = { filter: filter.filter, numRecords: filter.numRecords, key: '' };
      setFilter(newFilter);
      setValue('');
      queryClient.invalidateQueries('keyValuePairs');
      queryClient.invalidateQueries('keyCounts');
      
      // Refresh data immediately after save
      getData(newFilter, pagination.page).then(() => {
        console.log('Data refresh completed after double-click');
      });
    }).catch((error) => {
      console.error('Double-click save error:', error);
      showToast('An error occurred while saving the value', 'error');
    });
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type, show: true });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3000);
  };

  useEffect(() => {
    // Access the keyCounts data from the query
    const keyCounts = keyCountsQuery.data;

    if (keyCounts) {
      // Sort the keyCounts array by count in descending order
      const sortedKeyCounts = keyCounts.sort((a, b) => b.count - a.count);

      // Get the top 100 keys
      const topKeys = sortedKeyCounts.slice(0, 100);

      // Set the filterValues to an array of top key values
      const filterValues = topKeys.map(keyCount => keyCount.key);

      // Extract groups from keys that contain ":"
      const groupCounts = {};
      keyCounts.forEach(({ key, count }) => {
        if (key.includes(':')) {
          const group = key.split(':')[0];
          groupCounts[group] = (groupCounts[group] || 0) + count;
        }
      });

      // Sort groups by count in descending order
      const sortedGroups = Object.entries(groupCounts)
        .sort(([,a], [,b]) => b - a)
        .map(([group]) => group);

      // Set the filterValues state
      setFilterValues(filterValues);
      setGroupFilterValues(sortedGroups);
    }
  }, [keyCountsQuery.data]);

  // Initial data loading effect for Android first-open issue
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Only load initial data on Android and if we don't have data yet
        if (Capacitor.isNativePlatform() && state.length === 0) {
          console.log('Loading initial data for Android...');
          
          // Wait a bit for database to initialize
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Try to get recent data with proper pagination (use default 50 records)
          const options = {
            limit: defaultNumRecords, // Use the default 50 records
            page: 1,
            showAll: true // Get data without default date filtering
          };
          
          const result = await mobileDatabase.getAllEntries(options);
          
          if (result && ((Array.isArray(result) && result.length > 0) || 
                        (result.data && Array.isArray(result.data) && result.data.length > 0))) {
            
            const dataArray = Array.isArray(result) ? result : result.data;
            console.log('Initial data loaded successfully:', dataArray.length, 'entries');
            
            setState(dataArray); // Show all entries from the result (up to defaultNumRecords)
            setPagination({
              page: 1,
              totalPages: result.pagination ? result.pagination.totalPages : Math.ceil(dataArray.length / defaultNumRecords),
              total: result.pagination ? result.pagination.total : dataArray.length
            });
          } else {
            console.log('No initial data found or database still initializing');
          }
        }
      } catch (error) {
        console.log('Initial data loading failed:', error);
        // Don't show error to user, just log it
      }
    };
    
    loadInitialData();
  }, [state.length]); // Run when state changes

  const getData = useCallback(async (filter, page = 1) => {
    let response;
    const showAllParam = 'true'; // Always show all data
    
    // Check if running as native app
    if (Capacitor.isNativePlatform()) {
      // Use mobile database - for now get all entries
      const data = await mobileDatabase.getAllEntries();
      
      console.log('Mobile getData called:', {
        totalEntries: data.length,
        filter: filter,
        datePeriod: datePeriod,
        page: page
      });
      
      // Apply filtering if needed
      let filteredData = data;
      if (filter && filter.filter && typeof filter.filter === 'string' && filter.filter.length) {
        filteredData = data.filter(item => 
          item.key.toLowerCase().includes(filter.filter.toLowerCase())
        );
        console.log('Applied filter.filter:', filter.filter, 'resulted in:', filteredData.length, 'entries');
      }
      
      // Apply specific key filter if provided (but only if it's different from the main filter)
      if (filter && filter.key && filter.key.length && filter.key !== filter.filter) {
        filteredData = filteredData.filter(item => 
          item.key.toLowerCase().includes(filter.key.toLowerCase())
        );
        console.log('Applied filter.key:', filter.key, 'resulted in:', filteredData.length, 'entries');
      }
      
      // Apply date filtering if needed
      if (datePeriod !== 'all') {
        const now = new Date();
        const todayString = now.toISOString().split('T')[0];
        
        let dateFilter = null;
        switch (datePeriod) {
          case 'today':
            dateFilter = (item) => item.date.startsWith(todayString);
            break;
          case 'week':
            const weekAgo = new Date(now);
            weekAgo.setDate(weekAgo.getDate() - 7);
            dateFilter = (item) => new Date(item.date) >= weekAgo;
            break;
          case 'month':
            const monthAgo = new Date(now);
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            dateFilter = (item) => new Date(item.date) >= monthAgo;
            break;
          case 'custom':
            if (dateRange.from && dateRange.to) {
              dateFilter = (item) => {
                const itemDate = item.date.split('T')[0];
                return itemDate >= dateRange.from && itemDate <= dateRange.to;
              };
            }
            break;
          default:
            // 'all' case - no date filtering
            dateFilter = null;
            break;
        }
        
        if (dateFilter) {
          filteredData = filteredData.filter(dateFilter);
        }
      }
      
      // Sort by date (newest first)
      filteredData.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      // Apply pagination
      const startIndex = (page - 1) * filter.numRecords;
      const endIndex = startIndex + filter.numRecords;
      const paginatedData = filteredData.slice(startIndex, endIndex);
      
      const paginationInfo = {
        page: page,
        totalPages: Math.ceil(filteredData.length / filter.numRecords),
        total: filteredData.length
      };
      
      console.log('Mobile data loaded:', {
        totalEntries: data.length,
        filteredEntries: filteredData.length,
        paginatedEntries: paginatedData.length,
        filter: filter,
        datePeriod: datePeriod
      });
      
      if (paginatedData && paginatedData.length) {
        const labels = paginatedData.map((d) => (d.date)).reverse();
        const values = paginatedData.map((d) => !parseFloat(d.value) ? 1:d.value).reverse();

        setState(paginatedData);
        setPagination(paginationInfo);
        setChartData({
          labels: labels,
          datasets: [
            {
              label: filter.key,
              backgroundColor: 'rgba(255, 99, 132, 0.2)',
              borderColor: 'rgba(255, 99, 132, 1)',
              borderWidth: 1,
              data: values
            }
          ]
        });
      } else {
        setState([]);
        setPagination({ page: 1, totalPages: 1, total: 0 });
        setChartData({ labels: [], datasets: [] });
      }
      return;
    }
    
    // Original server-based logic for browser
    const now = new Date();
    const todayString = now.getFullYear() + '-' + 
                       String(now.getMonth() + 1).padStart(2, '0') + '-' + 
                       String(now.getDate()).padStart(2, '0');
    
    let dateParams = null;
    switch (datePeriod) {
      case 'today':
        dateParams = {
          from: todayString,
          to: todayString
        };
        console.log('Today date params:', dateParams);
        break;
      case 'week':
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekAgoString = weekAgo.getFullYear() + '-' + 
                             String(weekAgo.getMonth() + 1).padStart(2, '0') + '-' + 
                             String(weekAgo.getDate()).padStart(2, '0');
        dateParams = {
          from: weekAgoString,
          to: todayString
        };
        console.log('Week date params:', dateParams);
        break;
      case 'month':
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        const monthAgoString = monthAgo.getFullYear() + '-' + 
                              String(monthAgo.getMonth() + 1).padStart(2, '0') + '-' + 
                              String(monthAgo.getDate()).padStart(2, '0');
        dateParams = {
          from: monthAgoString,
          to: todayString
        };
        console.log('Month date params:', dateParams);
        break;
      case 'custom':
        if (dateRange.from && dateRange.to) {
          dateParams = {
            from: dateRange.from,
            to: dateRange.to
          };
        }
        break;
      case 'all':
      default:
        dateParams = null;
        break;
    }
    
    // Build URL with date filtering
    let params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('showAll', showAllParam);
    
    if (dateParams) {
      params.append('dateFrom', dateParams.from);
      params.append('dateTo', dateParams.to);
    }
    
    if (filter && filter.filter && typeof filter.filter === 'string' && filter.filter.length) {
      params.append('limit', filter.numRecords.toString());
      response = await fetch(`/store/search/${filter.filter}/${filter.numRecords}?${params.toString()}`);
    } else {
      params.append('limit', filter.numRecords.toString());
      response = await fetch(`/store?${params.toString()}`);
    }

    const responseData = await response.json();
    
    // Handle both old format (array) and new format (object with data and pagination)
    const data = responseData.data || responseData;
    const paginationInfo = responseData.pagination || { page: 1, totalPages: 1, total: data.length };

    if (data && data.length) {
      const labels = data.map((d) => (d.date)).reverse();
      const values = data.map((d) => !parseFloat(d.value) ? 1:d.value).reverse();

      setState(data);
      setPagination(paginationInfo);
      setChartData({
        labels: labels,
        datasets: [
          {
            label: 'My Chart',
            data: values,
            fill: false,
            borderColor: 'rgb(75, 192, 192)',
            tension: 0.1,
          },
        ],
      });
    } else {
      setState([]);
      setPagination({ page: 1, totalPages: 1, total: 0 });
      setChartData(null);
    }
  }, [datePeriod, dateRange]);

  const { mutate } = useMutation(async () => {
    if (!filter.key) {
      return ''
    }
    let storeValue = value
    if (!storeValue && storeValue !== "0") {
      storeValue = "1"
    }
    
    // Check if running as native app
    if (Capacitor.isNativePlatform()) {
      // Use mobile database
      return await mobileDatabase.addEntry(filter.key, storeValue);
    } else {
      // Use server API
      const response = await fetch(`/store/${filter.key}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ value: storeValue })
      });
      const data = await response.json();
      return data;
    }
  }, {
    onSuccess: (data) => {
      console.log('Save success:', data);
      showToast(data.message);
      const newFilter = { filter: filter.filter, numRecords: filter.numRecords, key: '' };
      setFilter(newFilter);

      setValue('');
      queryClient.invalidateQueries('keyValuePairs');
      queryClient.invalidateQueries('keyCounts');
      
      console.log('Refreshing data with filter:', newFilter);
      // Refresh data immediately after save
      getData(newFilter, pagination.page).then(() => {
        console.log('Data refresh completed');
      });
    },
    onError: (error) => {
      console.error(error);
      showToast('An error occurred while saving the value', 'error');
    }
  });

  const { mutate: deleteMutate } = useMutation(async (recordToDelete) => {
    console.log('Deleting record:', recordToDelete);
    
    // Check if running as native app
    if (Capacitor.isNativePlatform()) {
      // Use mobile database
      const result = await mobileDatabase.deleteEntry(recordToDelete.id);
      return { ...result, deletedId: recordToDelete.id };
    } else {
      // Use server API
      const url = `/store/${recordToDelete.id}`;
      console.log('DELETE URL:', url);
      
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      console.log('DELETE response:', data);
      return { ...data, deletedId: recordToDelete.id };
    }
  }, {
    onSuccess: (data) => {
      showToast(data.message);
      // Immediately update the local state to remove the deleted item
      setState(prevState => prevState.filter(item => item.id !== data.deletedId));
      
      // Also invalidate queries and refetch data
      queryClient.invalidateQueries('keyValuePairs');
      queryClient.invalidateQueries('keyCounts');
      getData(filter, pagination.page);
    },
    onError: (error) => {
      console.error(error);
      showToast('An error occurred while deleting the record', 'error');
    }
  });

  useEffect(() => {
    getData(filter, pagination.page);
  }, [getData, filter, pagination.page]);

  const handleSubmit = (event) => {
    event.preventDefault();
    mutate();
  };

  const handleStaticFilterClick = (value) => {
    clickCountRef.current += 1;
    
    if (clickTimerRef.current) {
      clearTimeout(clickTimerRef.current);
    }
    
    clickTimerRef.current = setTimeout(() => {
      if (clickCountRef.current === 1) {
        // Single click - filter and focus value input
        setPagination({ page: 1, totalPages: 1, total: 0 }); // Reset pagination
        setFilter({ filter: value, numRecords: defaultNumRecords, key: value })
        // Focus value input after selecting individual filter (square buttons)
        setTimeout(() => {
          if (valueInputRef.current) {
            valueInputRef.current.focus();
          }
        }, 100);
      } else if (clickCountRef.current === 2) {
        // Double click - add entry with value "1" without focusing
        handleDoubleClick(value);
      }
      
      // Reset click count
      clickCountRef.current = 0;
    }, 300); // 300ms delay to detect double clicks
  }

  const handleGroupFilterClick = (value) => {
    setPagination({ page: 1, totalPages: 1, total: 0 }); // Reset pagination
    setFilter({ filter: value, numRecords: defaultNumRecords, key: value })
    // No focus for group filters
  }

  const handleEmptyFilterClick = () => {
    // Reset animation if it's already running
    if (isSpinning) {
      setIsSpinning(false);
      // Use a tiny delay to ensure class is removed before adding it back
      setTimeout(() => {
        setIsSpinning(true);
      }, 10);
    } else {
      setIsSpinning(true);
    }
    
    // Reset filter to empty
    setPagination({ page: 1, totalPages: 1, total: 0 });
    setFilter({ filter: '', numRecords: defaultNumRecords, key: '' });
    
    // Stop spinning after animation completes
    setTimeout(() => {
      setIsSpinning(false);
    }, 500); // Match the animation duration
  }

  const setFilterValue = (event) => {
    setPagination({ page: 1, totalPages: 1, total: 0 }); // Reset pagination
    setFilter({ filter: event.target.value, numRecords: defaultNumRecords })
  }

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    
    // Scroll to pagination section after a short delay to allow data to load
    setTimeout(() => {
      if (paginationRef.current) {
        paginationRef.current.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center' 
        });
      }
    }, 100);
  }

  const setExistingToForm = (key, value) => {
    setValue(value)
    setFilter({ filter: key, numRecords: defaultNumRecords, key })
  }

  const handleDeleteRecord = (record, event) => {
    event.stopPropagation(); // Prevent the row click event
    if (window.confirm(`Are you sure you want to delete this record?\nKey: ${record.key}\nValue: ${record.value}\nDate: ${formatDate(record.date)}`)) {
      deleteMutate(record);
    }
  }

  const handleDateClick = (date, event) => {
    event.stopPropagation(); // Prevent the row click event
    const fullDate = new Date(date).toLocaleString('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'long'
    });
    alert(`Full date: ${fullDate}`);
  }

  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) {
      showToast('No data to export', 'error');
      return;
    }
    
    const csvContent = [
      ['Date', 'Key', 'Value'], // Header row
      ...data.map(row => [
        row.date ? new Date(row.date).toLocaleString('ru-RU') : '',
        row.key || '',
        row.value || ''
      ])
    ].map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const handleExportAll = async () => {
    try {
      showToast('Exporting all data...', 'info');
      
      let allData;
      
      if (Capacitor.isNativePlatform()) {
        // Use mobile database for native apps
        allData = await mobileDatabase.exportAll();
      } else {
        // Export ALL data - ignore all filters, date filters, and search terms
        let params = new URLSearchParams();
        params.append('limit', '9999999'); // Get all records
        params.append('showAll', 'true'); // This tells backend to ignore default 1-month filter
        
        // Always use the base endpoint to get ALL data regardless of any filters
        const url = `/store?${params.toString()}`;
        
        const response = await fetch(url);
        const responseData = await response.json();
        allData = responseData.data || responseData;
      }
      
      if (allData && allData.length) {
        const filename = `lifelogger_all_data_${new Date().toISOString().split('T')[0]}.csv`;
        exportToCSV(allData, filename);
        showToast(`Exported ${allData.length} records to ${filename}`, 'success');
      } else {
        showToast('No data to export', 'error');
      }
    } catch (error) {
      console.error('Export error:', error);
      showToast('Error exporting data', 'error');
    }
  }

  const handleExportFiltered = async () => {
    try {
      showToast('Exporting filtered data...', 'info');
      
      // Get date period parameters inline
      const now = new Date();
      const todayString = now.getFullYear() + '-' + 
                         String(now.getMonth() + 1).padStart(2, '0') + '-' + 
                         String(now.getDate()).padStart(2, '0');
      
      let dateParams = null;
      switch (datePeriod) {
        case 'today':
          dateParams = {
            from: todayString,
            to: todayString
          };
          break;
        case 'week':
          const weekAgo = new Date(now);
          weekAgo.setDate(weekAgo.getDate() - 7);
          const weekAgoString = weekAgo.getFullYear() + '-' + 
                               String(weekAgo.getMonth() + 1).padStart(2, '0') + '-' + 
                               String(weekAgo.getDate()).padStart(2, '0');
          dateParams = {
            from: weekAgoString,
            to: todayString
          };
          break;
        case 'month':
          const monthAgo = new Date(now);
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          const monthAgoString = monthAgo.getFullYear() + '-' + 
                                String(monthAgo.getMonth() + 1).padStart(2, '0') + '-' + 
                                String(monthAgo.getDate()).padStart(2, '0');
          dateParams = {
            from: monthAgoString,
            to: todayString
          };
          break;
        case 'custom':
          if (dateRange.from && dateRange.to) {
            const fromDate = new Date(dateRange.from);
            const toDate = new Date(dateRange.to);
            const fromString = fromDate.getFullYear() + '-' + 
                              String(fromDate.getMonth() + 1).padStart(2, '0') + '-' + 
                              String(fromDate.getDate()).padStart(2, '0');
            const toString = toDate.getFullYear() + '-' + 
                           String(toDate.getMonth() + 1).padStart(2, '0') + '-' + 
                           String(toDate.getDate()).padStart(2, '0');
            dateParams = {
              from: fromString,
              to: toString
            };
          }
          break;
        case 'all':
        default:
          dateParams = null;
          break;
      }
      
      let filteredData;
      
      if (Capacitor.isNativePlatform()) {
        // Use mobile database for native apps
        let options = {
          limit: 9999999,
          showAll: true
        };
        
        if (dateParams) {
          options.dateFrom = dateParams.from;
          options.dateTo = dateParams.to;
        }
        
        if (filter && filter.filter && typeof filter.filter === 'string' && filter.filter.length) {
          // Use search function for filtered data
          const searchResult = await mobileDatabase.searchEntries(filter.filter, options);
          filteredData = searchResult.data || searchResult;
        } else {
          // Use getAllEntries for unfiltered data
          const result = await mobileDatabase.getAllEntries(options);
          filteredData = result.data || result;
        }
      } else {
        // Browser mode - use fetch API
        let params = new URLSearchParams();
        params.append('limit', '9999999'); // Get all records
        params.append('showAll', 'true');
        
        if (dateParams) {
          params.append('dateFrom', dateParams.from);
          params.append('dateTo', dateParams.to);
        }
        
        let response;
        if (filter && filter.filter && typeof filter.filter === 'string' && filter.filter.length) {
          response = await fetch(`/store/search/${filter.filter}/9999999?${params.toString()}`);
        } else {
          response = await fetch(`/store?${params.toString()}`);
        }
        
        const responseData = await response.json();
        filteredData = responseData.data || responseData;
      }
      
      if (filteredData && filteredData.length) {
        const periodLabel = datePeriod === 'all' ? 'all' : datePeriod;
        const filterLabel = filter && filter.filter ? `_${filter.filter}` : '';
        const filename = `lifelogger_filtered${filterLabel}_${periodLabel}_${new Date().toISOString().split('T')[0]}.csv`;
        exportToCSV(filteredData, filename);
        showToast(`Exported ${filteredData.length} filtered records to ${filename}`, 'success');
      } else {
        showToast('No filtered data to export', 'error');
      }
    } catch (error) {
      console.error('Export error:', error);
      showToast('Error exporting filtered data', 'error');
    }
  }
  return (
    <div className='form-container'>
      {/* Filter input at top */}
      <input 
        className="material-input__input" 
        id="key" 
        type="text" 
        placeholder="Filter" 
        defaultValue={filter.filter} 
        onChange={setFilterValue}
        onFocus={() => setIsKeyboardOpen(true)}
        onBlur={() => setIsKeyboardOpen(false)}
      />

      {/* Main content area */}
      <ul>
        {state && state.length > 0 && state.map(({ id, date, key, value }, ind) => (
          <li className="row" key={`${key}${date}${value}${ind}`} onClick={() => setExistingToForm(key, value)}>
            <div 
              className='row-date row-item' 
              onClick={(event) => handleDateClick(date, event)}
              title="Click to see full date"
              style={{ cursor: 'pointer' }}
            >
              {formatDate(date)}
            </div>
            <div className='row-key row-item'>{key}</div>
            <div className={`row-value row-item ${value && value.length > 10 ? 'long-value' : ''}`}>{value}</div>
            <button 
              className="delete-button" 
              onClick={(event) => handleDeleteRecord({ id, date, key, value }, event)}
              title="Delete record"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      
      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="pagination-container" ref={paginationRef}>
          <button 
            className="pagination-btn" 
            onClick={() => handlePageChange(1)}
            disabled={pagination.page === 1}
          >
            First
          </button>
          <button 
            className="pagination-btn" 
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page === 1}
          >
            Previous
          </button>
          <span className="pagination-info">
            {pagination.page}&nbsp;/&nbsp;{pagination.totalPages}
          </span>
          <button 
            className="pagination-btn" 
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page === pagination.totalPages}
          >
            Next
          </button>
          <button 
            className="pagination-btn" 
            onClick={() => handlePageChange(pagination.totalPages)}
            disabled={pagination.page === pagination.totalPages}
          >
            Last
          </button>
        </div>
      )}
      
      {/* Record Count Info */}
      <div className="controls-container">
        <div className="pagination-info">
          {pagination.total === 0 ? 'No data' : `Showing ${state.length} of ${pagination.total} records`}
        </div>
      </div>
      
      <div className='chart'>
        {chartData && <Line data={chartData} options={chartOptions} />}
      </div>
      
      {/* Collapsible Export Section at Bottom */}
      <div className="export-section">
        <button 
          className="export-toggle-button"
          onClick={() => setExportVisible(!exportVisible)}
        >
          {exportVisible ? '▲ Hide Export Options' : '▼ Show Export Options'}
        </button>
        
        {exportVisible && (
          <div className="export-controls">
            {/* Date Period Selector */}
            <div className="date-period-section">
              <h4>Date Period</h4>
              <div className="date-period-buttons">
                <button 
                  className={`period-button ${datePeriod === 'all' ? 'active' : ''}`}
                  onClick={() => setDatePeriod('all')}
                >
                  All
                </button>
                <button 
                  className={`period-button ${datePeriod === 'today' ? 'active' : ''}`}
                  onClick={() => setDatePeriod('today')}
                >
                  Today
                </button>
                <button 
                  className={`period-button ${datePeriod === 'week' ? 'active' : ''}`}
                  onClick={() => setDatePeriod('week')}
                >
                  Last Week
                </button>
                <button 
                  className={`period-button ${datePeriod === 'month' ? 'active' : ''}`}
                  onClick={() => setDatePeriod('month')}
                >
                  Last Month
                </button>
                <button 
                  className={`period-button ${datePeriod === 'custom' ? 'active' : ''}`}
                  onClick={() => setDatePeriod('custom')}
                >
                  Custom Range
                </button>
              </div>
              
              {/* Custom Date Range Fields */}
              {datePeriod === 'custom' && (
                <div className="date-range-inputs">
                  <input 
                    type="date" 
                    placeholder="From"
                    value={dateRange.from}
                    onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                  />
                  <input 
                    type="date" 
                    placeholder="To"
                    value={dateRange.to}
                    onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                  />
                </div>
              )}
            </div>
            
            {/* Export Buttons */}
            <div className="export-buttons">
              <button 
                className="export-button export-all" 
                onClick={handleExportAll}
                title="Export all data as CSV"
              >
                Export All Data (CSV)
              </button>
              <button 
                className="export-button export-filtered" 
                onClick={handleExportFiltered}
                disabled={!state || state.length === 0}
                title="Export only currently filtered data as CSV"
              >
                Export Filtered Data (CSV)
              </button>
            </div>
          </div>
        )}
      </div>
      
      {/* Toast notification */}
      {toast.message && (
        <div className={`toast ${toast.type} ${toast.show ? 'show' : ''}`}>
          {toast.message}
        </div>
      )}
      
      {/* Form for quick adding */}
      <form onSubmit={handleSubmit} className={isKeyboardOpen ? 'keyboard-open' : ''}>
        <div className='input-container'>
          <input 
            ref={keyInputRef}
            type="text" 
            placeholder="Key" 
            value={filter.key} 
            onChange={(event) => setFilter({...filter, key: event.target.value})} 
            onFocus={() => setIsKeyboardOpen(true)}
            onBlur={() => setIsKeyboardOpen(false)}
          />
          <input 
            type="text" 
            placeholder="Value" 
            value={value} 
            ref={valueInputRef}
            onChange={(event) => setValue(event.target.value)}
            onFocus={() => setIsKeyboardOpen(true)}
            onBlur={() => setIsKeyboardOpen(false)}
          />
          <button className={`${!filter.key && 'disabled'} save-button`} type="submit">⏎</button>
        </div>
      </form>

      {/* Filter group buttons - 1 row */}
      {!isKeyboardOpen && (
        <div className='filter-button-container-group'>
          <div className={`filter-button filter-button-empty ${isSpinning ? 'spinning' : ''}`} key='empty' onClick={handleEmptyFilterClick}></div>
          {groupFilterValues.map((value) => {
            const isActive = filter && filter.filter && typeof filter.filter === 'string' && (
              filter.filter === value || 
              filter.filter.startsWith(value + ':')
            );
            return (
              <div className={`filter-button filter-button-group ${isActive ? 'active' : ''}`}
                key={value}
                onClick={() => handleGroupFilterClick(value)}>
                {value}
              </div>
            )
          }
          )}
        </div>
      )}

      {/* Individual filter buttons - 2 rows */}
      {!isKeyboardOpen && (
        <div className='filter-button-container'>
          {filterValues.map((value, index) => {
            console.log(value, filter)
            if (filter && filter.filter && typeof filter.filter === 'string' && filter.filter.length && !value.includes(filter.filter)) {
              return null
            }

            const isActive = filter && filter.filter && filter.filter === value;
            return (
              <div className={`filter-button ${isActive ? 'active' : ''}`}
                key={value}
                onClick={() => handleStaticFilterClick(value)}>
                {value}
              </div>
            )
          }
          )}
        </div>
      )}
    </div>
  );
}

function App({ dataPredefined, onSubmitTest }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <KeyValueForm dataPredefined={dataPredefined} onSubmitTest={onSubmitTest} />
    </QueryClientProvider>
  );
}

export default App;
