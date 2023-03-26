import React from 'react';
import { QueryClient, QueryClientProvider, useQuery, useMutation } from 'react-query';
import "./KeyValueForm.scss";

export function KeyValueForm({ dataPredefined = null, onSubmitTest = null }) {
  const [key, setKey] = React.useState('');
  const [value, setValue] = React.useState('');
  const [message, setMessage] = React.useState(null);

  const queryClient = new QueryClient();

  const { data = dataPredefined, isLoading, error } = useQuery('keyValuePairs', async () => {
    const response = await fetch('/store');
    const data = await response.json();
    return data;
  });

  const { mutate } = useMutation(async () => {
    const response = await fetch(`/store/${key}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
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

  const handleSubmit = (event) => {
    event.preventDefault();
    mutate();
  };

  if (isLoading && !dataPredefined) {
    return <p>Loading...</p>;
  }

  if (error) {
    return <p>An error occurred while fetching the data</p>;
  }

  return (
    <div>
      <h1>Key-Value Store</h1>
      <form onSubmit={onSubmitTest || handleSubmit}>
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
        {data.map(({ key, value }) => (
          <li key={key}>{key}: {value}</li>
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
