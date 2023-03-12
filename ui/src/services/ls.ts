const ls = window.localStorage;

const get = (key: string) => {
  try {
    return ls.getItem(key);
  }
  catch (e) {
    return null;
  }
};

const set = (key: string, value: string) => ls.setItem(key, value);

const setJSON = (key: string, obj: any) => set(key, JSON.stringify(obj));

const getJSON = (key: string) => {
  try {
    return JSON.parse(get(key) || '') || null;
  }
  catch (e) {
    return null;
  }
};

const remove = (key: string) => {
  try {
    return ls.removeItem(key);
  }
  catch (e) {
    return false;
  }
};

const clear = () => {
  try {
    return ls.clear();
  }
  catch (e) {
    return false;
  }
};

export default {
  get,
  set,
  setJSON,
  getJSON,
  remove,
  clear
};
