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

const defaultNumRecords = 50

export function KeyValueForm({ dataPredefined = null, onSubmitTest = null }) {
  const [state, setState] = useState([]);
  const [filterValues, setFilterValues] = useState([]);
  const [value, setValue] = useState('');
  const [message, setMessage] = useState(null);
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

      // Set the filterValues state
      setFilterValues(filterValues);
    }
  }, [keyCountsQuery.data]);


  async function getData(filter) {
    let response
    if (filter && filter.filter && filter.filter.length) {
      response = await fetch(`/store/search/${filter.filter}/${filter.numRecords}`);
    } else {
      response = await fetch(`/store`);
    }

    const data = await response.json()

    if (data && data.length) {
      const labels = data.map((d) => (d.date)).reverse();
      const values = data.map((d) => !parseFloat(d.value) ? 1:d.value).reverse();

      setState(data)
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
      setMessage(data.message);
      setFilter({ filter: filter.filter, numRecords: filter.numRecords, key:'' })

      setValue('');
      queryClient.invalidateQueries('keyValuePairs');
      getData(filter);
    },
    onError: (error) => {
      console.error(error);
      setMessage('An error occurred while saving the value');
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
  return (
    <div className='form-container'>
      <form onSubmit={onSubmitTest || handleSubmit}>
        <input className="material-input__input" id="key" type="text" placeholder="Filter" defaultValue={filter.filter} onChange={setFilterValue} />

        <div className='filter-button-container-group'>
          <div className="filter-button filter-button-empty" key='empty' onClick={() => handleStaticFilterClick('')}></div>
          {["sport", "lek", "feel"].map((value) => {
            return (
              <div className="filter-button filter-button-group"
                key={value}
                onClick={() => handleStaticFilterClick(value)}
                onDoubleClick={handleDoubleClick}>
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
      {message && <p>{message}</p>}
      <ul>
        {state && state.length && state.map(({ date, key, value }, ind) => (
          <li className="row" key={`${key}${date}${value}${ind}`} onClick={() => setExistingToForm(key, value)}>
            <div className='row-date row-item'>{formatDate(date)}</div>
            <div className='row-key  row-item'>{key}</div>
            <div className='row-key  row-item'>{value}</div>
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
