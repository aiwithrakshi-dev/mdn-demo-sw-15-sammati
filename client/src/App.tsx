import {lazy,Suspense,useEffect} from 'react';
import {BrowserRouter,Routes,Route,useLocation,Link} from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import {Skeleton,Brand,Button} from './components/ui/product';
const Landing=lazy(()=>import('./pages/Landing'));
const Auth=lazy(()=>import('./pages/Auth'));
const AppShell=lazy(()=>import('./components/AppShell'));
const Dashboard=lazy(()=>import('./pages/Dashboard'));
const ResourcePage=lazy(()=>import('./pages/Resources'));
const Settings=lazy(()=>import('./pages/Settings'));
const DesignSystem=lazy(()=>import('./pages/DesignSystem'));
const Admin=lazy(()=>import('./pages/Admin'));
const Onboarding=lazy(()=>import('./pages/Onboarding'));
const PublicPages=()=>import('./pages/PublicPages');
const Notice=lazy(()=>PublicPages().then(m=>({default:m.NoticePage})));
const Rights=lazy(()=>PublicPages().then(m=>({default:m.RightsPage})));
const Preferences=lazy(()=>PublicPages().then(m=>({default:m.PreferencesPage})));
const Demo=lazy(()=>PublicPages().then(m=>({default:m.DemoSite})));
const Law=lazy(()=>PublicPages().then(m=>({default:m.LawPackPage})));
const Privacy=lazy(()=>PublicPages().then(m=>({default:()=> <m.LegalPage kind="privacy"/>})));
const Terms=lazy(()=>PublicPages().then(m=>({default:()=> <m.LegalPage kind="terms"/>})));
function NavigationReset(){const loc=useLocation();useEffect(()=>{window.scrollTo(0,0);document.title=`${loc.pathname.startsWith('/app')?'Workspace · ':''}Sammati — Privacy, in order`;},[loc.pathname]);return null}
function Missing(){return <main className="empty-state" style={{minHeight:'100vh'}}><Brand/><h1>This page isn’t in the registry.</h1><p>The link may have moved. Let’s get you back to a useful place.</p><Link to="/" className="btn btn-primary">Back to home</Link><Link to="/app" className="text-link">Open your workspace</Link></main>}
export default function App(){useEffect(()=>{document.documentElement.classList.toggle('dark',localStorage.getItem('sammati-theme')==='dark')},[]);return <ErrorBoundary><BrowserRouter><NavigationReset/><Suspense fallback={<main className="page-content"><Skeleton/></main>}><Routes><Route path="/" element={<Landing/>}/>{['login','signup','forgot-password','reset-password/:token','invite/:token'].map(path=><Route key={path} path={`/${path}`} element={<Auth/>}/>)}<Route path="/n/:orgSlug/:propertySlug" element={<Notice/>}/><Route path="/rights/:orgSlug" element={<Rights/>}/><Route path="/preferences/:orgSlug" element={<Preferences/>}/><Route path="/demo-sites/:slug" element={<Demo/>}/><Route path="/law-pack" element={<Law/>}/><Route path="/privacy" element={<Privacy/>}/><Route path="/terms" element={<Terms/>}/><Route path="/app" element={<AppShell/>}><Route index element={<Dashboard/>}/><Route path="onboarding" element={<Onboarding/>}/>{['properties','scans','data-map','notices','consents','requests','processors','incidents','retention','children','safeguards','obligations','documents','activity','team'].map(kind=><Route key={kind} path={`${kind}/:id?`} element={<ResourcePage kind={kind}/>}/>)}<Route path="settings/*" element={<Settings/>}/><Route path="design-system" element={<DesignSystem/>}/></Route><Route path="/admin" element={<AppShell/>}><Route index element={<Admin/>}/>{["law-pack","organizations","users","system","tracker-catalogue"].map(kind=><Route key={kind} path={kind} element={<Admin/>}/>)}</Route><Route path="*" element={<Missing/>}/></Routes></Suspense></BrowserRouter></ErrorBoundary>}
