// src/lib/timeformatter.ts
import { parseDateOnly } from './dateOnly';

type FormatType = 'time_only' | 'time24' | 'date_only' | 'formal' | undefined;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const addzero = (n: number): string => (n < 10 ? `0${n}` : `${n}`);

const timeformatter = (
  date: string | Date,
  type?: FormatType,
  withTime?: boolean,
  timeComesFirst?: boolean,
): string => {
  const _date = new Date(date);
  if (isNaN(_date.getTime())) return '';

  const _month = MONTHS[_date.getMonth()];
  const getDate = _date.getDate();
  const getHours = _date.getHours();
  const getMinutes = _date.getMinutes();
  const getMonth = _date.getMonth() + 1;
  const getFullYear = _date.getFullYear();
  const getDateStr = _date.toDateString();

  const _day =
    getDate > 3 ? `${getDate}th`
    : getDate === 3 ? '3rd'
    : getDate === 2 ? '2nd'
    : getDate === 1 ? '1st'
    : null;

  const _time = `${addzero(getHours % 12 === 0 ? 12 : getHours % 12)}:${addzero(getMinutes)} ${getHours >= 12 ? 'PM' : 'AM'}`;
  const _time24 = `${addzero(getHours)}:${addzero(getMinutes)}`;

  if (type === 'time_only') return _time;
  if (type === 'time24') return _time24;
  if (type === 'date_only') {
    return `${getFullYear}-${String(getMonth).padStart(2, '0')}-${String(getDate).padStart(2, '0')}`;
  }

  if (type === 'formal') {
    let time = `${_month.slice(0, 3)} ${getDate}, ${getFullYear}`;
    if (withTime) time = timeComesFirst ? `${_time}, ${time}` : `${time}, ${_time}`;
    return time;
  }

  const today = new Date().toDateString();
  const yesterday = new Date(new Date().setDate(new Date().getDate() - 1)).toDateString();

  let time =
    today === getDateStr ? `Today at ${_time}`
    : yesterday === getDateStr ? `Yesterday at ${_time}`
    : `${_day} ${_month} ${getFullYear} at ${_time}`;

  if (withTime) {
    time = timeComesFirst
      ? `${_time}, ${_day} ${_month} ${getFullYear}`
      : time;
  }

  return time;
};

export const combineTimeAndDate = (
  date: string | Date | null,
  time: string | Date | null,
): Date => {
  const _date = parseDateOnly(date) || new Date();
  const year = _date.getFullYear();
  const month = _date.getMonth();
  const day = _date.getDate();

  let hours = 13;
  let minutes = 0;

  if (!time) {
    hours = 13;
    minutes = 0;
  } else if (typeof time === 'string' && /^\d{1,2}:\d{2}$/.test(time)) {
    const [h, m] = time.split(':');
    hours = Number(h);
    minutes = Number(m);
  } else {
    const t = new Date(time);
    hours = t.getHours();
    minutes = t.getMinutes();
  }

  return new Date(year, month, day, hours, minutes);
};

const getMins = (min: number): number => min % 60;
const getHours = (sec: number): number => sec / 60;

export const calcTime = (sec: number | undefined | null): string => {
  if (!sec || sec <= 0) return '—';
  const hours = Math.floor(getHours(sec));
  const mins = Math.round(getMins(sec));
  return hours < 1 ? `${mins} minutes` : `${hours}h ${mins}m`;
};

export const calcTimeEst = (sec: number): string => {
  const hours = Math.floor(getHours(sec));
  const mins = Math.round(getMins(sec));
  return hours >= 3 ? `${hours} - ${hours + 2} hours` : `1 - 3 hours`;
};

export default timeformatter;