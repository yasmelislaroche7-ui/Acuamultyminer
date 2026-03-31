import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseUnits, formatUnits, parseGwei } from "viem";
import {
  MINING_ADDRESS, MINING_ABI, ERC20_MINIMAL_ABI,
  WLD_TOKEN_ADDRESS, H2O_TOKEN_ADDRESS, BTCH2O_TOKEN_ADDRESS
} from "../config/mining.js";
import "../styles/MiningPanel.css";

const GAS = {
  gas: 700_000n,
  maxFeePerGas: parseGwei("0.003"),
  maxPriorityFeePerGas: parseGwei("0.001"),
};

const MAXUINT256 = BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff");
const ZERO = "0x0000000000000000000000000000000000000000";

function fmt(val, decimals = 18, dp = 4) {
  if (val === undefined || val === null) return "—";
  try { return parseFloat(formatUnits(BigInt(val.toString()), decimals)).toFixed(dp); } catch { return "—"; }
}

function fmtShort(val, decimals = 18) {
  if (val === undefined || val === null) return "—";
  try {
    const n = parseFloat(formatUnits(BigInt(val.toString()), decimals));
    if (n >= 1000) return n.toLocaleString("es-ES", { maximumFractionDigits: 2 });
    return n.toFixed(6);
  } catch { return "—"; }
}

export default function MiningPanel() {
  const { address: userAddr, isConnected } = useAccount();
  const { writeContractAsync, isPending } = useWriteContract();
  const [txHash, setTxHash] = useState(null);
  const { isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash });
  const [msg, setMsg] = useState("");
  const busy = isPending || isConfirming;

  // ─── Live pending rewards (refresh every 10s) ────────────────────────────
  const { data: pending, refetch: refetchPending } = useReadContract({
    address: MINING_ADDRESS, abi: MINING_ABI,
    functionName: "pendingRewards",
    args: [userAddr ?? ZERO],
    query: { refetchInterval: 10_000, enabled: !!userAddr }
  });

  // ─── User info ───────────────────────────────────────────────────────────
  const { data: userInfo, refetch: refetchUser } = useReadContract({
    address: MINING_ADDRESS, abi: MINING_ABI,
    functionName: "users",
    args: [userAddr ?? ZERO],
    query: { refetchInterval: 30_000, enabled: !!userAddr }
  });

  // ─── Contract params ─────────────────────────────────────────────────────
  const { data: priceWLD }     = useReadContract({ address: MINING_ADDRESS, abi: MINING_ABI, functionName: "packagePriceWLD",   query: { refetchInterval: 60_000 } });
  const { data: h2oRate }      = useReadContract({ address: MINING_ADDRESS, abi: MINING_ABI, functionName: "h2oRatePerYear",    query: { refetchInterval: 60_000 } });
  const { data: btch2oRate }   = useReadContract({ address: MINING_ADDRESS, abi: MINING_ABI, functionName: "btch2oRatePerYear", query: { refetchInterval: 60_000 } });
  const { data: h2oPool }      = useReadContract({ address: MINING_ADDRESS, abi: MINING_ABI, functionName: "h2oPool",           query: { refetchInterval: 30_000 } });
  const { data: btch2oPool }   = useReadContract({ address: MINING_ADDRESS, abi: MINING_ABI, functionName: "btch2oPool",        query: { refetchInterval: 30_000 } });
  const { data: totalPowerAll }= useReadContract({ address: MINING_ADDRESS, abi: MINING_ABI, functionName: "totalPower",        query: { refetchInterval: 60_000 } });

  // ─── WLD allowance ───────────────────────────────────────────────────────
  const { data: wldAllowance, refetch: refetchWldAllowance } = useReadContract({
    address: WLD_TOKEN_ADDRESS, abi: ERC20_MINIMAL_ABI,
    functionName: "allowance",
    args: [userAddr ?? ZERO, MINING_ADDRESS],
    query: { refetchInterval: 15_000, enabled: !!userAddr }
  });

  const userPower      = userInfo ? Number(userInfo[0]) : 0;
  const pendingH2O     = pending?.[0] ?? 0n;
  const pendingBTCH2O  = pending?.[1] ?? 0n;
  const hasPending     = pendingH2O > 0n || pendingBTCH2O > 0n;
  const hasMining      = userPower > 0;
  const priceBig       = priceWLD ?? 0n;
  const needsApprove   = wldAllowance !== undefined && priceBig > 0n && wldAllowance < priceBig;

  const refetchAll = () => {
    refetchPending();
    refetchUser();
    refetchWldAllowance();
  };

  const exec = async (fn) => {
    setMsg("⏳ Enviando transacción...");
    try {
      const tx = await fn();
      setTxHash(tx);
      setMsg("✅ Transacción enviada — confirmando...");
      setTimeout(() => { refetchAll(); setMsg(""); }, 8000);
    } catch (e) {
      setMsg(`❌ ${e.shortMessage || e.message?.slice(0, 140) || "Error desconocido"}`);
    }
  };

  const handleApproveWLD = () => exec(() => writeContractAsync({
    address: WLD_TOKEN_ADDRESS, abi: ERC20_MINIMAL_ABI,
    functionName: "approve",
    args: [MINING_ADDRESS, MAXUINT256],
    ...GAS
  }));

  const handleBuyPackage = () => exec(() => writeContractAsync({
    address: MINING_ADDRESS, abi: MINING_ABI,
    functionName: "buyPackage",
    args: [1n],
    ...GAS
  }));

  const handleBoost = () => exec(() => writeContractAsync({
    address: MINING_ADDRESS, abi: MINING_ABI,
    functionName: "buyPackage",
    args: [1n],
    ...GAS
  }));

  const handleClaim = () => exec(() => writeContractAsync({
    address: MINING_ADDRESS, abi: MINING_ABI,
    functionName: "claimRewards",
    args: [],
    ...GAS
  }));

  if (!isConnected) return null;

  const priceDisplay = priceWLD ? `${fmt(priceWLD, 18, 2)} WLD` : "1 WLD";
  const packageValue = priceWLD ? `${fmt(BigInt(userPower) * priceBig, 18, 2)} WLD` : "—";

  return (
    <div className="mining-wrapper">
      <div className="mining-header">
        <h2>⛏ Minería de Tokens</h2>
        <span className="mining-badge">ACTIVO</span>
      </div>

      <div className="mining-card">
        {msg && (
          <div className={`mining-msg ${msg.startsWith("✅") ? "success" : msg.startsWith("❌") ? "error" : "info"}`}>
            {msg}
          </div>
        )}

        {!hasMining ? (
          /* ─── No package yet ─────────────────────────────────────── */
          <div className="mining-empty">
            <div className="mining-empty-icon">⛏</div>
            <h3>Empieza a Minar</h3>
            <p>
              Compra tu paquete de minería permanente y empieza a acumular
              recompensas en <strong>H2O</strong> y <strong>BTCH2O</strong> de forma continua.
              Puedes reclamar tus ganancias en cualquier momento.
            </p>
            <div className="mining-price-highlight">
              ⚡ Precio del paquete: {priceDisplay}
            </div>

            <div className="mining-actions" style={{ justifyContent: "center" }}>
              {needsApprove ? (
                <button className="btn-mine" onClick={handleApproveWLD} disabled={busy}>
                  {busy ? "⏳ Procesando..." : "🔓 Aprobar WLD"}
                </button>
              ) : (
                <button className="btn-mine" onClick={handleBuyPackage} disabled={busy}>
                  {busy ? "⏳ Procesando..." : `⛏ Comprar Paquete — ${priceDisplay}`}
                </button>
              )}
            </div>

            {needsApprove && (
              <p className="approve-notice">
                Primero debes aprobar el gasto de WLD, luego podrás comprar el paquete.
              </p>
            )}

            <div className="mining-pool-bar" style={{ justifyContent: "center", marginTop: 24 }}>
              <div className="pool-chip">🌊 Pool H2O: <strong>{fmtShort(h2oPool)}</strong></div>
              <div className="pool-chip">₿ Pool BTCH2O: <strong>{fmtShort(btch2oPool)}</strong></div>
              <div className="pool-chip">⚡ Mineros: <strong>{totalPowerAll?.toString() ?? "—"}</strong></div>
            </div>
          </div>
        ) : (
          /* ─── Active mining ─────────────────────────────────────── */
          <>
            <div className="mining-rig-visual">
              <div className="rig-frame">
                <div className="rig-icon">⛏</div>
                <div className="rig-lights">
                  <div className="rig-light" />
                  <div className="rig-light" />
                  <div className="rig-light" />
                  <div className="rig-light" />
                </div>
                <div className="rig-info">
                  <span className="rig-label">Poder de Minería</span>
                  <span className="rig-value">×{userPower}</span>
                  <span className="rig-sublabel">unidades activas</span>
                </div>
              </div>
            </div>

            <div className="mining-stats-row">
              <div className="mining-stat">
                <span className="mining-stat-label">Valor del Paquete</span>
                <span className="mining-stat-value cyan">{packageValue}</span>
                <span className="mining-stat-sub">{userPower} unidad{userPower !== 1 ? "es" : ""} × {priceDisplay}</span>
              </div>
              <div className="mining-stat">
                <span className="mining-stat-label">Recompensa H2O por unidad/año</span>
                <span className="mining-stat-value purple">{fmt(h2oRate, 18, 0)} H2O</span>
                <span className="mining-stat-sub">Total: {h2oRate && userPower ? fmt(BigInt(userPower) * (h2oRate ?? 0n), 18, 0) : "—"} H2O/año</span>
              </div>
              <div className="mining-stat">
                <span className="mining-stat-label">Recompensa BTCH2O por unidad/año</span>
                <span className="mining-stat-value green">{fmt(btch2oRate, 18, 0)} BTCH2O</span>
                <span className="mining-stat-sub">Total: {btch2oRate && userPower ? fmt(BigInt(userPower) * (btch2oRate ?? 0n), 18, 0) : "—"} BTCH2O/año</span>
              </div>
            </div>

            <div className="mining-pending-box">
              <div className="pending-title">Recompensas Pendientes a Reclamar</div>
              <div className="pending-tokens">
                <div className="pending-token">
                  <span className="pending-token-name">💧 H2O</span>
                  <span className="pending-token-amount">{fmtShort(pendingH2O)}</span>
                  <span className="pending-token-unit">tokens disponibles</span>
                </div>
                <div className="pending-token">
                  <span className="pending-token-name">₿ BTCH2O</span>
                  <span className="pending-token-amount">{fmtShort(pendingBTCH2O)}</span>
                  <span className="pending-token-unit">tokens disponibles</span>
                </div>
              </div>
            </div>

            <div className="mining-actions">
              <button className="btn-claim-mining" onClick={handleClaim} disabled={busy || !hasPending}>
                {busy ? "⏳ Procesando..." : "💰 Reclamar Recompensas"}
              </button>

              {needsApprove ? (
                <button className="btn-boost" onClick={handleApproveWLD} disabled={busy}>
                  {busy ? "⏳..." : "🔓 Aprobar WLD para aumentar poder"}
                </button>
              ) : (
                <button className="btn-boost" onClick={handleBoost} disabled={busy}>
                  {busy ? "⏳ Procesando..." : `⚡ Aumentar Poder (+1 unidad — ${priceDisplay})`}
                </button>
              )}
            </div>

            <div className="mining-pool-bar">
              <div className="pool-chip">🌊 Pool H2O: <strong>{fmtShort(h2oPool)}</strong></div>
              <div className="pool-chip">₿ Pool BTCH2O: <strong>{fmtShort(btch2oPool)}</strong></div>
              <div className="pool-chip">⚡ Mineros totales: <strong>{totalPowerAll?.toString() ?? "—"}</strong></div>
              <div className="pool-chip">📋 Contrato: <a href={`https://worldscan.org/address/${MINING_ADDRESS}`} target="_blank" rel="noreferrer" style={{ color: "#00d4ff", textDecoration: "none" }}>{MINING_ADDRESS.slice(0,10)}...↗</a></div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
