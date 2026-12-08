import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom'
import { ErrorPage } from './pages/admin/error/index.tsx'
import './index.css'
import { AppMenuItem, menuItems } from './constants.tsx'
import { BlankPage } from './pages/admin/blankPage/index.tsx'
import { AuthProvider, ProtectedRoutes, RequirePrivilege } from './components/authentication'
import { Movies, Player, Users, Web } from './pages/web'
import LoginForm from './pages/admin/login/index.tsx'
import RegisterForm from './pages/admin/register/index.tsx'
import { ThemeProvider } from './components/theme/themeProvider.tsx'
import { DASHBOARD_PRIVILEGES } from './utils/privileges.ts'

const wrapWithPrivilege = (item: AppMenuItem) => {
	const page = item.component ? item.component : <BlankPage />;
	if (!item.requiredPrivilege) {
		return page;
	}
	if (Array.isArray(item.requiredPrivilege)) {
		return <RequirePrivilege anyOf={item.requiredPrivilege}>{page}</RequirePrivilege>;
	}
	return <RequirePrivilege scope={item.requiredPrivilege}>{page}</RequirePrivilege>;
};

const getChildRoutes = (item: AppMenuItem) => {
	if (item.ischild === 'true') {
		return null;
	}

	const element = wrapWithPrivilege(item);

	if (item.children) {
		return (
			<Route key={item.key}>
				<Route path={item.to} element={element} />
				{item.children.map((child) => getChildRoutes(child))}
			</Route>
		);
	}

	return <Route key={item.key} path={item.to} element={element} />;
};

const router = (
	<ThemeProvider>
		<Router>
			<AuthProvider>
				<Routes>
					<Route path='/' element={<ProtectedRoutes />} >
						<Route index element={<Users />} />
						<Route
							path="web"
							element={
								<RequirePrivilege scope="catalog:read">
									<Web />
								</RequirePrivilege>
							}
							errorElement={<ErrorPage />}
						>
							<Route path="catalog" element={<Movies />} />
							<Route path=':type/videos' element={<Movies />} />
							<Route path='play/:id/season/:season/episode/:episode' element={<Player />} />
							<Route path='play/:id' element={<Player />} />
						</Route>
						<Route
							path="dashboard"
							element={
								<RequirePrivilege anyOf={DASHBOARD_PRIVILEGES}>
									<App />
								</RequirePrivilege>
							}
							errorElement={<ErrorPage />}
						>
							<Route index element={<Navigate to="/dashboard/home" replace />} />
							{menuItems.map((item) => getChildRoutes(item))}
						</Route>
					</Route>
					<Route path='/login' element={<LoginForm />} />
					<Route path='/register' element={<RegisterForm />} />
					<Route path='/logout' element={<ErrorPage />} />
				</Routes>
			</AuthProvider>
		</Router>
	</ThemeProvider>
)

ReactDOM.createRoot(document.getElementById('root')!).render(
	router
)
