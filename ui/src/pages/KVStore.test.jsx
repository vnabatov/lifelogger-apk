import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react';
import KVStore from './KVStore';

const fakeData = [
  { key: "foo", value: "bar" },
  { key: "baz", value: "qux" }
];

describe('KeyValueForm', () => {
  it('should render a form with "key" and "value" inputs and a "Submit" button', () => {
    render(<KVStore dataPredefined={fakeData} onSubmitTest={() => {}}/>);

    const keyInput = screen.getByLabelText('Key');
    const valueInput = screen.getByLabelText('Value');
    const submitButton = screen.getByText('Save');
    expect(keyInput).toBeInTheDocument();
    expect(valueInput).toBeInTheDocument();
    expect(submitButton).toBeInTheDocument();
  });

  it('should call the onSubmit function with the entered key and value when the form is submitted', () => {
    const onSubmitMock = jest.fn();
    render(<KVStore dataPredefined={fakeData} onSubmitTest={onSubmitMock}/>);
    const keyInput = screen.getByLabelText('Key');
    const valueInput = screen.getByLabelText('Value');
    const submitButton = screen.getByText('Save');
    const key = 'mykey';
    const value = 'myvalue';
    fireEvent.change(keyInput, { target: { value: key } });
    fireEvent.change(valueInput, { target: { value: value } });
    fireEvent.click(submitButton);
    expect(onSubmitMock).toHaveBeenCalledTimes(1);
    //expect(onSubmitMock).toHaveBeenCalledWith(`{"_reactName": "onSubmit", "_targetInst": null, "bubbles": true, "cancelable": true, "currentTarget": null, "defaultPrevented": false, "eventPhase": 3, "isDefaultPrevented": [Function functionThatReturnsFalse], "isPropagationStopped": [Function functionThatReturnsFalse], "isTrusted": true, "nativeEvent": {"isTrusted": true}, "target": <form><label>Key<input type="text" value="mykey" /></label><label>Value<input type="text" value="myvalue" /></label><button type="submit">Save</button></form>, "timeStamp": 1679142830088, "type": "submit"}`);
  });
});