import { useState } from "react";
import { useAccount } from "wagmi";
import { useContractRead, useIsOwner } from "../hooks/useContract.js";
import PositionCard from "../components/PositionCard.jsx";
import MiningPanel from "../components/MiningPanel.jsx";
import "../styles/Dashboard.css";

function NftIdChip({ tokenId }) {
  const [copied, setCopied] = useState(false);
  const idStr = tokenId.toString();
  const handleCopy = () => {
    navigator.clipboard.writeText(idStr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 8,
      background: "rgba(0,212,255,0.08)", border: "1px solid rgba(0,212,255,0.2)",
      borderRadius: 8, padding: "6px 12px", fontSize: 13,
    }}>
      <span style={{ fontFamily: "monospace", color: "var(--accent2)" }}>NFT #{idStr}</span>
      <button
        onClick={handleCopy}
        style={{
          background: copied ? "rgba(16,185,129,0.15)" : "rgba(255,255,255,0.06)",
          border: "1px solid " + (copied ? "rgba(16,185,129,0.4)" : "rgba(255,255,255,0.1)"),
          borderRadius: 5, padding: "2px 8px", cursor: "pointer",
          fontSize: 11, color: copied ? "#10b981" : "var(--text2)",
        }}
      >
        {copied ? "✅ Copiado" : "Copiar"}
      </button>
      <a
        href={`https://app.uniswap.org/positions/${idStr}`}
        target="_blank" rel="noreferrer"
        style={{ fontSize: 11, color: "var(--text2)", textDecoration: "none" }}
      >↗</a>
    </div>
  );
}

export default function Dashboard() {
  const { isConnected } = useAccount();
  const isOwner = useIsOwner();
  const { data: positions } = useContractRead("getManagedPositions", [], true);

  if (!isConnected) {
    return (
      <div className="dashboard-connect">
        <div className="connect-card">
          <div className="connect-icon">💧</div>
          <h1>Acua Company</h1>
          <h2>AutoReinvest Bot · World Chain</h2>
          <p>
            Conecta tu wallet para ver y gestionar tus posiciones de liquidez,
            hacer stake, minar H2O y BTCH2O, y reinvertir recompensas automáticamente.
          </p>
          <w3m-button />
          <div className="connect-features">
            <div className="connect-feature"><span>⛏</span><p>Minería H2O + BTCH2O</p></div>
            <div className="connect-feature"><span>🔒</span><p>Staking con APR/APY</p></div>
            <div className="connect-feature"><span>💎</span><p>9 tokens en staking</p></div>
            <div className="connect-feature"><span>📊</span><p>Monitoreo en tiempo real</p></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-top">
        <div className="dashboard-title">
          <h1>Panel de Control</h1>
          <span className="chain-badge">🌍 World Chain</span>
        </div>
      </div>

      {/* ─── Mining Section ──────────────────────────────────────────── */}
      <MiningPanel />

      {/* ─── Active NFT Positions ────────────────────────────────────── */}
      {positions && positions.length > 0 && (
        <div className="config-section" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>📋 Posiciones Activas del Pool</h3>
            <span style={{ fontSize: 12, color: "var(--text2)" }}>IDs de NFT en gestión</span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {positions.map(id => <NftIdChip key={id.toString()} tokenId={id} />)}
          </div>
        </div>
      )}

      {/* ─── Uniswap V3 Positions ────────────────────────────────────── */}
      <div className="positions-section">
        <div className="section-header">
          <h2>Posiciones Uniswap V3</h2>
        </div>

        {!positions || positions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p>No hay posiciones gestionadas por el bot.</p>
          </div>
        ) : (
          <div className="positions-grid">
            {positions.map(id => (
              <PositionCard
                key={id.toString()}
                tokenId={id}
                isOwner={isOwner}
                onRemove={() => {}}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
