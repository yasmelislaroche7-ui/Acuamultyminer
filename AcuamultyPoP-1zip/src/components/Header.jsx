import { Link, useLocation } from "react-router-dom";
import { useAccount, useBalance } from "wagmi";
import { useIsOwner } from "../hooks/useContract.js";
import { formatEther } from "viem";
import "../styles/Header.css";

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

export default function Header() {
  const { isConnected } = useAccount();
  const isOwner = useIsOwner();
  const location = useLocation();

  return (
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
        <w3m-button />
      </div>
    </header>
  );
}
