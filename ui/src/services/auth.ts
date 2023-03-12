import cookie from 'js-cookie';
import { TOKEN_KEY } from 'constant';

export const getToken = () => cookie.get(TOKEN_KEY) || null;
