import React from "react";
import { View, Text, TouchableOpacity, Animated } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { FinanceCard } from "./OwnerAccountSubcomponents";
import styles from "../OwnerAccountScreen.styles";

interface OwnerFinancialSummarySectionProps {
  t: (key: string) => string;
  formatNumber: (num: number) => string;
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  triggerCoinAnimation: () => void;
  setFinanceRowLayout: (layout: any) => void;
  setIncomeLayout: (layout: any) => void;
  setExpensesLayout: (layout: any) => void;
  setProfitLayout: (layout: any) => void;
  profitPulseAnim: Animated.Value;
  profitGlowOpacity: Animated.Value;
  coinsAnim: Array<{
    anim: Animated.ValueXY;
    opacity: Animated.Value;
    scale: Animated.Value;
    rot: Animated.Value;
  }>;
}

export const OwnerFinancialSummarySection: React.FC<OwnerFinancialSummarySectionProps> = ({
  t,
  formatNumber,
  totalIncome,
  totalExpenses,
  netProfit,
  triggerCoinAnimation,
  setFinanceRowLayout,
  setIncomeLayout,
  setExpensesLayout,
  setProfitLayout,
  profitPulseAnim,
  profitGlowOpacity,
  coinsAnim,
}) => {
  return (
    <View style={[styles.section, styles.financialSection]}>
      <View style={styles.sectionHeader}>
        <TouchableOpacity
          onPress={triggerCoinAnimation}
          activeOpacity={0.7}
          style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
        >
          <Text style={styles.sectionTitle}>{t("financial_summary") || "Financial Summary"}</Text>
          <Ionicons name="sparkles" size={16} color="#7C3AED" />
        </TouchableOpacity>
      </View>
      <View style={styles.financeRow} onLayout={(e) => setFinanceRowLayout(e.nativeEvent.layout)}>
        <FinanceCard
          onLayout={(e: any) => setIncomeLayout(e.nativeEvent.layout)}
          title={t("income") || "Income"}
          value={`₹${formatNumber(totalIncome)}`}
          color="#2563EB"
          icon="trending-up"
          bg="#EFF6FF"
        />
        <FinanceCard
          onLayout={(e: any) => setExpensesLayout(e.nativeEvent.layout)}
          title={t("expenses") || "Expenses"}
          value={`₹${formatNumber(totalExpenses)}`}
          color="#DC2626"
          icon="trending-down"
          bg="#FEF2F2"
        />
      </View>
      <Animated.View
        collapsable={false}
        onLayout={(e) => setProfitLayout(e.nativeEvent.layout)}
        style={{ transform: [{ scale: profitPulseAnim }] }}
      >
        <LinearGradient
          colors={netProfit >= 0 ? ["#ECFDF5", "#D1FAE5"] : ["#FFF1F2", "#FFE4E6"]}
          style={styles.profitCard}
        >
          <View style={styles.profitContent}>
            <View>
              <Text
                style={[
                  styles.profitLabel,
                  netProfit >= 0 ? styles.profitLabelPositive : styles.profitLabelNegative,
                ]}
              >
                {t("net_profit") || "Net Profit"}
              </Text>
              <Text
                style={[
                  styles.profitValue,
                  netProfit >= 0 ? styles.profitValuePositive : styles.profitValueNegative,
                ]}
              >
                ₹{formatNumber(Math.abs(netProfit))}
              </Text>
              <View style={styles.profitGrowthRow}>
                <Ionicons
                  name={netProfit >= 0 ? "arrow-up-circle" : "arrow-down-circle"}
                  size={16}
                  color={netProfit >= 0 ? "#059669" : "#DC2626"}
                />
                <Text
                  style={[
                    styles.profitGrowthText,
                    netProfit >= 0
                      ? styles.profitGrowthTextPositive
                      : styles.profitGrowthTextNegative,
                  ]}
                >
                  {netProfit >= 0 ? t("profitable") || "Profitable" : t("loss") || "Loss"}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.profitIconContainer,
                netProfit >= 0 ? styles.profitIconBgPositive : styles.profitIconBgNegative,
              ]}
            >
              <Ionicons
                name={netProfit >= 0 ? "cash-outline" : "trending-down-outline"}
                size={38}
                color={netProfit >= 0 ? "#059669" : "#DC2626"}
              />
            </View>
          </View>

          <Animated.View
            style={[styles.profitGlowOverlay, { opacity: profitGlowOpacity }]}
            pointerEvents="none"
          />
        </LinearGradient>
      </Animated.View>

      {/* Guided Financial Flow Animation Layer */}
      <View style={styles.flowAnimationLayer} pointerEvents="none">
        {coinsAnim.map((coin, index) => (
          <Animated.View
            key={index}
            style={[
              styles.particleCoinContainer,
              {
                opacity: coin.opacity,
                transform: [
                  { translateX: coin.anim.x },
                  { translateY: coin.anim.y },
                  { scale: coin.scale },
                  {
                    rotate: coin.rot.interpolate({
                      inputRange: [0, 2],
                      outputRange: ["0deg", "720deg"],
                    }),
                  },
                  {
                    rotateY: coin.rot.interpolate({
                      inputRange: [0, 2],
                      outputRange: ["0deg", "1440deg"],
                    }),
                  },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={["#FFE082", "#FFB300", "#FF8F00"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.particleCoinGradient}
            >
              <View style={styles.particleCoinInner}>
                <Text style={styles.particleCoinText}>₹</Text>
              </View>
            </LinearGradient>
          </Animated.View>
        ))}
      </View>
    </View>
  );
};

export default OwnerFinancialSummarySection;
