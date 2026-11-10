// Customer/src/components/ActiveClean/AmendCountDown.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { Text } from '@ui';
import { useTheme } from '@theme';
import { useAppTranslation } from '../../i18n';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { acceptAmend } from '../../state/actions/dashboard/acceptAmend';

const AmendCountDown: React.FC = () => {
  const { theme } = useTheme();
  const { t } = useAppTranslation();
  const { colors } = theme;
  const dispatch = useDispatch<AppDispatch>();

  const amendRequestTime = useSelector(
    (s: RootState) => s.user.amendRequestTime,
  );
  const serverTimeOffset = useSelector(
    (s: RootState) => s.user.serverTimeOffset,
  );

  const [time, setTime] = useState({ min: '01', sec: '00' });
  const hasAcceptedRef = useRef(false);

  useEffect(() => {
    if (!amendRequestTime || hasAcceptedRef.current) return;

    const ONE_MINUTE_MS = 60 * 1000;

    const updateTimer = () => {
      const now = new Date(Date.now() + (serverTimeOffset || 0));
      const serverStart = new Date(amendRequestTime);
      const start = serverStart > now ? now : serverStart;
      const elapsed = Math.max(0, now.getTime() - start.getTime());
      const remaining = ONE_MINUTE_MS - elapsed;

      if (remaining <= 0) {
        setTime({ min: '00', sec: '00' });
        if (!hasAcceptedRef.current) {
          hasAcceptedRef.current = true;
          dispatch(
            acceptAmend({ payload: { status: 1, notes: '' }, callBack: () => {} }),
          );
        }
        return false;
      }

      const totalSec = Math.ceil(remaining / 1000);
      const min = Math.floor(totalSec / 60);
      const sec = totalSec % 60;
      setTime({
        min: min < 10 ? `0${min}` : `${min}`,
        sec: sec < 10 ? `0${sec}` : `${sec}`,
      });
      return true;
    };

    updateTimer();
    const interval = setInterval(() => {
      if (!updateTimer()) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [amendRequestTime, serverTimeOffset, dispatch]);

  return (
    <Text
      color={'#0B071B'}
      fontType={'roboto'}
      semibold
      style={{ fontSize: 16, textAlign: 'center' }}
    >
      {t('cleanDetails.count_down', { defaultValue: 'Auto-accept in' })}{' '}
      <Text
        color={colors.brandPurple ?? colors.primary}
        fontType={'roboto'}
        bold
        style={{ fontSize: 16 }}
      >
        {`${time.min}:${time.sec}`}
      </Text>
    </Text>
  );
};

export default AmendCountDown;