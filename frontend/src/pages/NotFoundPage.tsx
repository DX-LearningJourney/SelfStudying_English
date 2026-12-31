import { Link } from 'react-router';
import { Button } from '../components/ui/primitives';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 text-center">
      <p className="font-mono text-sm font-bold text-accent">404</p>
      <h1 className="mt-2 font-heading text-3xl font-extrabold text-text">Không tìm thấy trang</h1>
      <p className="mt-2 max-w-md text-sm text-text-muted">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/">
          <Button variant="outline">Trang chủ</Button>
        </Link>
        <Link to="/app/dashboard">
          <Button variant="navy">Về Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
