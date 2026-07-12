import Layout from "./Layout.jsx";

import KeyDecoder from "./KeyDecoder";

import ZemGo from "./ZemGo";

import Dashboard from "./Dashboard";

import Transactions from "./Transactions";

import Reports from "./Reports";

import Invoices from "./Invoices";

import Customers from "./Customers";

import PurchaseOrders from "./PurchaseOrders";

import Products from "./Products";

import DataManagement from "./DataManagement";

import CustomerTableDemo from "./CustomerTableDemo";

import Estimates from "./Estimates";

import Schedule from "./Schedule";

import NotificationSetupGuide from "./NotificationSetupGuide";

import Expenses from "./Expenses";

import Admin from "./Admin";

import StripeInvoicingSetup from "./StripeInvoicingSetup";

import Jobs from "./Jobs";

import Tasks from "./Tasks";

import Welcome_Setup from "./Welcome_Setup";

import AdminReset from "./AdminReset";

import FixImportedData from "./FixImportedData";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Dashboard: Dashboard,
    
    Transactions: Transactions,
    
    Reports: Reports,
    
    Invoices: Invoices,
    
    Customers: Customers,
    
    Products: Products,
    
    DataManagement: DataManagement,
    
    CustomerTableDemo: CustomerTableDemo,
    
    Estimates: Estimates,
    
    Schedule: Schedule,
    
    NotificationSetupGuide: NotificationSetupGuide,
    
    Expenses: Expenses,
    
    PurchaseOrders: PurchaseOrders,
    
    Admin: Admin,
    
    StripeInvoicingSetup: StripeInvoicingSetup,
    
    Jobs: Jobs,
    
    Tasks: Tasks,
    
    Welcome_Setup: Welcome_Setup,
    
    AdminReset: AdminReset,
    
    FixImportedData: FixImportedData,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Dashboard />} />
                
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/KeyDecoder" element={<KeyDecoder />} />

                <Route path="/ZemGo" element={<ZemGo />} />
                
                <Route path="/Transactions" element={<Transactions />} />
                
                <Route path="/Reports" element={<Reports />} />
                
                <Route path="/Invoices" element={<Invoices />} />
                
                <Route path="/PurchaseOrders" element={<PurchaseOrders />} />

                <Route path="/Customers" element={<Customers />} />
                
                <Route path="/Products" element={<Products />} />
                
                <Route path="/DataManagement" element={<DataManagement />} />
                
                <Route path="/CustomerTableDemo" element={<CustomerTableDemo />} />
                
                <Route path="/Estimates" element={<Estimates />} />
                
                <Route path="/Schedule" element={<Schedule />} />
                
                <Route path="/NotificationSetupGuide" element={<NotificationSetupGuide />} />
                
                <Route path="/Expenses" element={<Expenses />} />
                
                <Route path="/Admin" element={<Admin />} />
                
                <Route path="/StripeInvoicingSetup" element={<StripeInvoicingSetup />} />
                
                <Route path="/Jobs" element={<Jobs />} />
                
                <Route path="/Tasks" element={<Tasks />} />
                
                <Route path="/Welcome_Setup" element={<Welcome_Setup />} />
                
                <Route path="/AdminReset" element={<AdminReset />} />
                
                <Route path="/FixImportedData" element={<FixImportedData />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}