import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider, useQuery, useMutation } from 'react-query';
import './KeyValueForm.scss';

export const useGetWithFilter = (filter) => {
  return useQuery('keyValuePairs', async () => {
    console.log(filter);
    let response
   
    const data = await response.json();
    return data;
  });
};


export function KeyValueForm({ dataPredefined = null, onSubmitTest = null }) {
  const [key, setKey] = React.useState('');
  const [state, setState] = React.useState([]);
  const [value, setValue] = React.useState('');
  const [message, setMessage] = React.useState(null);

  const queryClient = new QueryClient();

  const [filter, setFilter] = useState('');


  const { mutate } = useMutation(async () => {
    if(!key || !value) {
      return ''
    }

    const response = await fetch(`/store/${key}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ value })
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
    async function getData(){
      let response
      if(filter && filter.filter && filter.filter.length) {
        response = await fetch(`/store/search/${filter.filter}`);
      } else {
        response = await fetch(`/store`);
      }
  
      const data = await response.json()
      console.log(data);
      setState(data)
    }
    getData()
  }, [filter])
 
  const handleSubmit = (event) => {
    event.preventDefault();
    mutate();
  };

  const setFilterValue = (event) => setFilter({ filter: event.target.value })

  return (
    <div>
      <h1>Key-Value Store</h1>
      <form onSubmit={onSubmitTest || handleSubmit}>
        <input
          id="key"
          type="text"
          onChange={setFilterValue}
        />
        <label>
          Key
          <input type="text" value={key} onChange={(event) => setKey(event.target.value)} />
        </label>
        <label>
          Value
          <input type="text" value={value} onChange={(event) => setValue(event.target.value)} />
        </label>
        <button type="submit">Save</button>
      </form>
      {message && <p>{message}</p>}
      <h2>Stored Key-Value Pairs:</h2>
      <ul>
        {state && state.length && state.map(({ date, key, value }) => (
          <li key={key}>{date} / {key}: {value}</li>
        ))}
      </ul>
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
