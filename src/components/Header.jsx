import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAccount, useBalance } from "wagmi";
import { useIsOwner } from "../hooks/useContract.js";
import { formatEther } from "viem";
import { MiniKit } from "@worldcoin/minikit-js";
import WorldAppModal from "./WorldAppModal.jsx";
import "../styles/Header.css";
import "../styles/WorldAppModal.css";

function EthBalance() {
  const { address } = useAccount();
  const { data } = useBalance({
    address,
    query: { refetchInterval: 8000, enabled: !!address },
  });
  if (!data) return null;
  const val = parseFloat(formatEther(data.value)).toFixed(4);
  return (
    <div className="eth-balance-badge">
      <span className="eth-dot">●</span>
      <span>{val} {data.symbol}</span>
    </div>
  );
}

function WorldAppBtn({ onClick }) {
  return (
    <button className="btn-world-app" onClick={onClick} title="Conectar con World App">
      <svg viewBox="0 0 40 40" width="18" height="18">
        <circle cx="20" cy="20" r="19" fill="#000" stroke="#fff" strokeWidth="2"/>
        <circle cx="20" cy="20" r="11" fill="none" stroke="#fff" strokeWidth="2.5"/>
        <circle cx="20" cy="20" r="4" fill="#fff"/>
      </svg>
      World App
    </button>
  );
}

export default function Header() {
  const { isConnected } = useAccount();
  const isOwner = useIsOwner();
  const location = useLocation();
  const [showWorldModal, setShowWorldModal] = useState(false);

  const isInMiniKit = (() => { try { return MiniKit.isInstalled(); } catch { return false; } })();

  return (
    <>
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <span className="logo-icon">💧</span>
            <span className="logo-text">Acua Company</span>
            <span className="logo-sub">AutoReinvest</span>
          </div>
          <nav className="nav">
            <Link className={`nav-link ${location.pathname === "/" ? "active" : ""}`} to="/">
              Dashboard
            </Link>
            <Link className={`nav-link ${location.pathname === "/staking" ? "active" : ""}`} to="/staking">
              Staking
            </Link>
            {isConnected && isOwner && (
              <Link className={`nav-link ${location.pathname === "/owner" ? "active" : ""}`} to="/owner">
                Owner
              </Link>
            )}
          </nav>
        </div>

        <div className="header-right">
          {isConnected && <EthBalance />}
          <div className="connect-btns-group">
            {!isInMiniKit && (
              <WorldAppBtn onClick={() => setShowWorldModal(true)} />
            )}
            <w3m-button />
          </div>
        </div>
      </header>

      {showWorldModal && <WorldAppModal onClose={() => setShowWorldModal(false)} />}
    </>
  );
}
