import { FC } from 'react';
import {
  TextField,
  InputProps
} from '@mui/material';
import { Controller, useFormContext } from 'react-hook-form';

type IFormInputProps = {
  name: string;
  label: string;
  isLoading: boolean;
} & InputProps;

const FormInput: FC<IFormInputProps> = ({ isLoading, name, label, ...otherProps }) => {
  const {
    control,
    formState: { errors }
  } = useFormContext();
  const { type } = otherProps;
  return (
    <Controller
      control={control}
      defaultValue=""
      name={name}
      render={({ field }) => (
        <TextField
          {...field}
          InputLabelProps={{ shrink: true }}
          sx={{ mb: 1, height: '5rem' }}
          required
          disabled={isLoading}
          fullWidth
          label={label}
          error={!!errors[name]}
          variant="outlined"
          helperText={errors[name] ? (errors[name]?.message as unknown as string) : ''}
          type={type}
        />
      )
      }
    />
  );
};

export default FormInput;
