import React from 'react';
import { SvgIcon } from '@mui/material';
import { ReactComponent as LogoIcon } from 'assets/logo.svg';

type ILogoProps = {
  height: number
}
const Logo = ({ height }: ILogoProps) => (
  <SvgIcon component={LogoIcon} inheritViewBox sx={{ height, width: height * 5 }} />
);

export default Logo;
