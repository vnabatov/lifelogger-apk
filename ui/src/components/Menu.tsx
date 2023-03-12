import { Box } from '@mui/material';
import MenuItem from './MenuItem';

const Menu = ({ items }: any) => (
  <Box>
    {items.map(({ title, to } : any) => <MenuItem key={title} title={title} to={to} />)}
  </Box>
);

export default Menu;
