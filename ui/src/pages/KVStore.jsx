import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider, useQuery, useMutation } from 'react-query';
import Chart from 'chart.js/auto';
import { Line } from "react-chartjs-2";
import 'chartjs-adapter-moment';
import moment from 'moment';

import './KeyValueForm.css';
const chartOptions = {
  scales: {
    x: {
      type: 'time',
      ticks: {
        source: 'data'
      },
      time: {
        displayFormats: {
          quarter: 'DD MMM HH:mm',
          day: 'DD MMM HH:mm',
          second: 'DD MMM HH:mm',
          minute: 'DD MMM HH:mm',
          month: 'DD MMM HH:mm',
        },
      },
      adapters: {
        date: {
          locale: 'enUS',
        },
      },
    }
  },
  plugins: {
    legend: { display: false },
  },

}
export const useGetWithFilter = (filter) => {
  return useQuery('keyValuePairs', async () => {
    let response

    const data = await response.json();
    return data;
  });
};

export const useGetKeyCounts = () => {
  return useQuery('keyCounts', async () => {
    const response = await fetch('/keys/count');
    const data = await response.json();
    return data.keyCounts;
  });
};

const formatDate = (dateVal) => {
  const options = {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  };
  return (new Date(dateVal)).toLocaleDateString('ru-RU', options)
}

const defaultNumRecords = 10

export function KeyValueForm({ dataPredefined = null, onSubmitTest = null }) {
  const [state, setState] = useState([]);
  const [filterValues, setFilterValues] = useState([]);
  const [groupFilterValues, setGroupFilterValues] = useState([]);
  const [value, setValue] = useState('');
  const [toast, setToast] = useState({ message: '', type: '', show: false });
  const [showAll, setShowAll] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filter, setFilter] = useState({
    filter: '',
    numRecords: defaultNumRecords
  });
  const [chartData, setChartData] = useState(null);

  const keyCountsQuery = useGetKeyCounts();
  const queryClient = new QueryClient();

  const handleDoubleClick = () => {
    if (filter.key) {
      mutate();
    }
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


  async function getData(filter, page = 1) {
    let response;
    const showAllParam = showAll ? 'true' : 'false';
    
    if (filter && filter.filter && filter.filter.length) {
      response = await fetch(`/store/search/${filter.filter}/${filter.numRecords}?page=${page}&showAll=${showAllParam}`);
    } else {
      response = await fetch(`/store?page=${page}&limit=${filter.numRecords}&showAll=${showAllParam}`);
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
  }

  const { mutate } = useMutation(async () => {
    if (!filter.key) {
      return ''
    }
    let storeValue = value
    if (!storeValue && storeValue !== "0") {
      storeValue = "1"
    }
    const response = await fetch(`/store/${filter.key}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ value: storeValue })
    });
    const data = await response.json();
    return data;
  }, {
    onSuccess: (data) => {
      showToast(data.message);
      setFilter({ filter: filter.filter, numRecords: filter.numRecords, key:'' })

      setValue('');
      queryClient.invalidateQueries('keyValuePairs');
      queryClient.invalidateQueries('keyCounts');
      getData(filter);
    },
    onError: (error) => {
      console.error(error);
      showToast('An error occurred while saving the value', 'error');
    }
  });

  const { mutate: deleteMutate } = useMutation(async (recordToDelete) => {
    console.log('Deleting record:', recordToDelete);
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
  }, {
    onSuccess: (data) => {
      showToast(data.message);
      // Immediately update the local state to remove the deleted item
      setState(prevState => prevState.filter(item => item.id !== data.deletedId));
      
      // Also invalidate queries and refetch data
      queryClient.invalidateQueries('keyValuePairs');
      queryClient.invalidateQueries('keyCounts');
      getData(filter);
    },
    onError: (error) => {
      console.error(error);
      showToast('An error occurred while deleting the record', 'error');
    }
  });

  useEffect(() => {
    getData(filter)
  }, [filter])

  const handleSubmit = (event) => {
    event.preventDefault();
    mutate();
  };

  const handleStaticFilterClick = (value) => {
    setFilter({ filter: value, numRecords: defaultNumRecords, key: value })
  }

  const setFilterValue = (event) => setFilter({ filter: event.target.value, numRecords: defaultNumRecords })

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
  return (
    <div className='form-container'>
      <form onSubmit={onSubmitTest || handleSubmit}>
        <input className="material-input__input" id="key" type="text" placeholder="Filter" defaultValue={filter.filter} onChange={setFilterValue} />

        <div className='filter-button-container-group'>
          <div className="filter-button filter-button-empty" key='empty' onClick={() => handleStaticFilterClick('')}></div>
          {groupFilterValues.map((value) => {
            return (
              <div className="filter-button filter-button-group"
                key={value}
                onClick={() => handleStaticFilterClick(value)}>
                {value}
              </div>
            )
          }
          )}
        </div>

        <div className='filter-button-container'>
          {filterValues.map((value, index) => {
            console.log(value, filter)
            if (filter && filter.filter && filter.filter.length && !value.includes(filter.filter)) {
              return ""
            }

            return (
              <div className="filter-button"
                key={value}
                onClick={() => handleStaticFilterClick(value)}
                onDoubleClick={handleDoubleClick}>
                {value}
              </div>
            )
          }
          )}
        </div>

        <div className='input-container'>
          <input type="text" placeholder="Key" value={filter.key} onChange={(event) => setFilter({...filter, key: event.target.value})} />
          <input type="text" placeholder="Value" value={value} onChange={(event) => setValue(event.target.value)} />
          <button className={`${!filter.key && 'disabled'} save-button`} type="submit">Save</button>
        </div>

      </form>
      <ul>
        {state && state.length && state.map(({ id, date, key, value }, ind) => (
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
            <div className='row-value row-item'>{value}</div>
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
      {state.length === filter.numRecords &&
        <button
          onClick={() => setFilter({ filter: filter.filter, numRecords: filter.numRecords + 10 })}><span>More</span></button>
      }
      <div className='chart'>
        {chartData && <Line data={chartData} options={chartOptions} />}
      </div>
      
      {/* Toast notification */}
      {toast.message && (
        <div className={`toast ${toast.type} ${toast.show ? 'show' : ''}`}>
          {toast.message}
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
