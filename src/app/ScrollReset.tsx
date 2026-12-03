import { useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';

// 다른 화면으로 가면 맨 위부터 보이게 (앞 화면의 스크롤이 남지 않게)
// 뒤로 · 앞으로는 브라우저가 위치를 돌려주고, 주소의 조건(?...)만 바뀌면 같은 화면이라 그대로 둠
const ScrollReset = () => {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const lastPathname = useRef(pathname);

  useLayoutEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    if (navigationType !== 'POP') window.scrollTo({ top: 0 });
  }, [pathname, navigationType]);

  return <Outlet />;
};

export default ScrollReset;
