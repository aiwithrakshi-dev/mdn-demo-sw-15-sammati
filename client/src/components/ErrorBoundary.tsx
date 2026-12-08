import {Component,type ReactNode} from 'react';
import {AlertTriangle,RotateCcw} from 'lucide-react';
import {Button} from './ui/product';
import {APP_NAME} from '@shared/product';
export default class ErrorBoundary extends Component<{children:ReactNode},{hasError:boolean}>{
 state={hasError:false};
 static getDerivedStateFromError(){return {hasError:true}}
 render(){if(this.state.hasError)return <div className="public-shell"><header className="public-header"><a href="/" className="brand">{APP_NAME}</a></header><main className="empty-state" role="alert"><AlertTriangle size={32}/><h1>This page couldn’t load</h1><p>Your saved workspace data is still in the database. Reload to try again.</p><Button onClick={()=>window.location.reload()}><RotateCcw size={16}/>Reload page</Button></main></div>;return this.props.children}
}
