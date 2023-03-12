import { Box } from '@mui/material';
import { Link } from 'react-router-dom';
import { styled } from '@mui/material/styles';

const Item = styled(Box)(({ theme }) => ({
  ...theme.typography.body2,
  padding: theme.spacing(1),
  textAlign: 'center',
  color: theme.palette.text.secondary
}));

const MenuItem = ({ title, to } : any) => (
  <Item>
    <Link to={to}>{title}</Link>
  </Item>
);

export default MenuItem;
