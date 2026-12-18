import { useState, useRef, useCallback, useEffect } from 'react';
import { Animated, Easing } from 'react-native';

export function useFinanceAnimation() {
  const [financeRowLayout, setFinanceRowLayout] = useState<any>({
    x: 0,
    y: 40,
    width: 350,
    height: 96,
  });
  const [incomeLayout, setIncomeLayout] = useState<any>({
    x: 0,
    y: 0,
    width: 165,
    height: 96,
  });
  const [expensesLayout, setExpensesLayout] = useState<any>({
    x: 180,
    y: 0,
    width: 165,
    height: 96,
  });
  const [profitLayout, setProfitLayout] = useState<any>({
    x: 0,
    y: 150,
    width: 350,
    height: 90,
  });

  const [profitPulseAnim] = useState(() => new Animated.Value(1));
  const [profitGlowOpacity] = useState(() => new Animated.Value(0));

  const numCoins = 4;
  const [coinsAnim] = useState(() =>
    Array.from({ length: numCoins }).map(() => ({
      anim: new Animated.ValueXY({ x: 0, y: 0 }),
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0.2),
      rot: new Animated.Value(0),
    }))
  );

  const layoutsRef = useRef({
    financeRow: financeRowLayout,
    income: incomeLayout,
    expenses: expensesLayout,
    profit: profitLayout,
  });

  useEffect(() => {
    layoutsRef.current = {
      financeRow: financeRowLayout,
      income: incomeLayout,
      expenses: expensesLayout,
      profit: profitLayout,
    };
  }, [financeRowLayout, incomeLayout, expensesLayout, profitLayout]);

  const loopAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const stopAnimation = useCallback(() => {
    if (loopAnimRef.current) {
      loopAnimRef.current.stop();
      loopAnimRef.current = null;
    }
    coinsAnim.forEach((coin) => {
      coin.opacity.setValue(0);
      coin.scale.setValue(0.2);
    });
  }, [coinsAnim]);

  const triggerCoinAnimation = useCallback(() => {
    if (loopAnimRef.current) {
      loopAnimRef.current.stop();
      loopAnimRef.current = null;
    }

    const {
      financeRow: curRow,
      income: curIncome,
      expenses: curExpenses,
      profit: curProfit,
    } = layoutsRef.current;

    const pIncome = {
      x: (curIncome?.x ?? 0) + (curIncome?.width || 165) / 2 - 13,
      y:
        (curRow?.y ?? 40) +
        (curIncome?.y ?? 0) +
        (curIncome?.height || 96) / 2 -
        13,
    };
    const pExpenses = {
      x: (curExpenses?.x ?? 180) + (curExpenses?.width || 165) / 2 - 13,
      y:
        (curRow?.y ?? 40) +
        (curExpenses?.y ?? 0) +
        (curExpenses?.height || 96) / 2 -
        13,
    };
    const pProfit = {
      x: (curProfit?.x ?? 0) + (curProfit?.width || 350) / 2 - 13,
      y: (curProfit?.y ?? 150) + (curProfit?.height || 90) / 2 - 13,
    };

    const peak1Y = Math.min(pIncome.y, pExpenses.y) - 40;
    const peak2Y = Math.min(pExpenses.y, pProfit.y) - 22;

    coinsAnim.forEach((coin) => {
      coin.anim.setValue({ x: pIncome.x, y: pIncome.y });
      coin.scale.setValue(0.2);
      coin.opacity.setValue(0);
      coin.rot.setValue(0);
    });

    const animations = coinsAnim.map((coin, i) => {
      const startDelay = i * 220;

      return Animated.sequence([
        Animated.delay(startDelay),
        Animated.parallel([
          Animated.timing(coin.anim.x, { toValue: pIncome.x, duration: 0, useNativeDriver: true }),
          Animated.timing(coin.anim.y, { toValue: pIncome.y, duration: 0, useNativeDriver: true }),
          Animated.timing(coin.rot, { toValue: 0, duration: 0, useNativeDriver: true }),
          Animated.timing(coin.opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
          Animated.timing(coin.scale, { toValue: 1.0, duration: 200, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(coin.anim.x, {
            toValue: pExpenses.x + (Math.random() - 0.5) * 8,
            duration: 520,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(coin.anim.y, {
              toValue: peak1Y,
              duration: 240,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(coin.anim.y, {
              toValue: pExpenses.y,
              duration: 280,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(coin.rot, { toValue: 1.0, duration: 520, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(coin.scale, { toValue: 1.25, duration: 80, useNativeDriver: true }),
          Animated.timing(coin.scale, { toValue: 1.0, duration: 80, useNativeDriver: true }),
          Animated.delay(80),
        ]),
        Animated.parallel([
          Animated.timing(coin.anim.x, {
            toValue: pProfit.x + (Math.random() - 0.5) * 14,
            duration: 600,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(coin.anim.y, {
              toValue: peak2Y,
              duration: 220,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(coin.anim.y, {
              toValue: pProfit.y,
              duration: 380,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(coin.rot, { toValue: 2.0, duration: 600, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(coin.scale, { toValue: 1.35, duration: 80, useNativeDriver: true }),
          Animated.parallel([
            Animated.timing(coin.opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
            Animated.timing(coin.scale, { toValue: 0.2, duration: 220, useNativeDriver: true }),
          ]),
        ]),
      ]);
    });

    const profitPulseSequence = Animated.sequence([
      Animated.delay(1500),
      Animated.parallel([
        Animated.sequence([
          Animated.timing(profitPulseAnim, { toValue: 1.04, duration: 160, useNativeDriver: true }),
          Animated.spring(profitPulseAnim, {
            toValue: 1.0,
            friction: 5,
            tension: 40,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(profitGlowOpacity, {
            toValue: 0.85,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.timing(profitGlowOpacity, {
            toValue: 0,
            duration: 450,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]);

    const waveAnim = Animated.parallel([...animations, profitPulseSequence]);
    loopAnimRef.current = waveAnim;
    waveAnim.start(({ finished }) => {
      if (finished) {
        loopAnimRef.current = null;
      }
    });
  }, [coinsAnim, profitPulseAnim, profitGlowOpacity]);

  useEffect(() => {
    return () => {
      stopAnimation();
    };
  }, [stopAnimation]);

  return {
    financeRowLayout,
    setFinanceRowLayout,
    incomeLayout,
    setIncomeLayout,
    expensesLayout,
    setExpensesLayout,
    profitLayout,
    setProfitLayout,
    profitPulseAnim,
    profitGlowOpacity,
    coinsAnim,
    triggerCoinAnimation,
    startLoopAnimation: triggerCoinAnimation,
    stopAnimation,
    loopAnimRef,
  };
}

export default useFinanceAnimation;
