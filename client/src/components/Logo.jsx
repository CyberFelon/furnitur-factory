import { Link } from 'react-router-dom';
import { BRAND } from '../brand.js';

export default function Logo() {
  return (
    <Link to="/" className="logo" aria-label={BRAND.name}>
      <span className="logo-mark">{BRAND.mark}</span>
      <span className="logo-sub">{BRAND.sub}</span>
    </Link>
  );
}
