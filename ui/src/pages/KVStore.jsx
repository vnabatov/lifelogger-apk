import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider, useQuery, useMutation } from 'react-query';
import './KeyValueForm.css';

export const useGetWithFilter = (filter) => {
  return useQuery('keyValuePairs', async () => {
    console.log(filter);
    let response

    const data = await response.json();
    return data;
  });
};


const formatDate = (dateVal) => {
  const options = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  return (new Date(dateVal)).toLocaleDateString('ru-RU', options)
}

const defaultNumRecords = 2

export function KeyValueForm({ dataPredefined = null, onSubmitTest = null }) {
  const [key, setKey] = React.useState('');
  const [state, setState] = React.useState([]);
  const [value, setValue] = React.useState('');
  const [message, setMessage] = React.useState(null);
  const [numRecords, setNumRecords] = useState(defaultNumRecords);

  const queryClient = new QueryClient();

  const [filter, setFilter] = useState('');


  const { mutate } = useMutation(async () => {
    if (!key) {
      return ''
    }
    let storeValue = value
    if (!storeValue && storeValue !== "0") {
      storeValue = "1"
    }
    const response = await fetch(`/store/${key}`, {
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
      setKey('');
      setValue('');
      queryClient.invalidateQueries('keyValuePairs');
    },
    onError: (error) => {
      console.error(error);
      setMessage('An error occurred while saving the value');
    }
  });

  useEffect(() => {
    console.log(numRecords)
    async function getData() {
      let response
      if (filter && filter.filter && filter.filter.length) {
        response = await fetch(`/store/search/${filter.filter}/${numRecords}`);
      } else {
        response = await fetch(`/store`);
      }

      const data = await response.json()
      console.log(data);
      if(data && data.length) {
        setState([...data])
      } else {
        setState([])
      }
    }
    getData()
  }, [filter, numRecords])

  const handleSubmit = (event) => {
    event.preventDefault();
    mutate();
  };

  const handleStaticFilterClick = (value) => {
    setNumRecords(defaultNumRecords)
    setKey(value)
    setFilter({ filter: value })
    setNumRecords(defaultNumRecords);
  }

  const setFilterValue = (event) => setFilter({ filter: event.target.value })

  const filterValues = ["", "temp", "nurofen"];

  return (
    <div className='form-container'>
      <form onSubmit={onSubmitTest || handleSubmit}>
        <div className='filter-button-container'>
          {filterValues.map((value, index) => (
            <div className="filter-button" key={index} onClick={() => handleStaticFilterClick(value)}>
              {value}
            </div>
          ))}
        </div>
        <input
          id="key"
          type="text"
          placeholder="Filter"
          defaultValue={filter.filter}
          onChange={setFilterValue}
        />
        <input type="text" placeholder="Key" value={key} onChange={(event) => setKey(event.target.value)} />
        <input type="text" placeholder="Value" value={value} onChange={(event) => setValue(event.target.value)} />
        <button type="submit">Save</button>
      </form>
      {message && <p>{message}</p>}
      <ul>
        {state && state.length && state.map(({ date, key, value }) => (
          <li key={key}>{formatDate(date)} / {key}: {value}</li>
        ))}
      </ul>
      {state.length === numRecords &&
        <button onClick={() => setNumRecords(numRecords + 2)}>See more</button>
      }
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
