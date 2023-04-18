import { Outlet } from 'react-router-dom';
import { Box, Grid } from '@mui/material';

import { styled } from '@mui/material/styles';

const Item = styled(Box)(({ theme }) => ({
  ...theme.typography.body2,
  padding: theme.spacing(1),
  textAlign: 'center',
  color: theme.palette.text.secondary
}));

const Layout = () => (
  <Box sx={{ width: '100%', height: 'calc(100% - 2rem)' }}>
    <Grid container rowSpacing={2} columnSpacing={{ xs: 2 }} height="100vh">
      <Grid item xs={12}>
        <Item><Outlet/></Item>
      </Grid>
    </Grid>
  </Box>
);

export default Layout;
