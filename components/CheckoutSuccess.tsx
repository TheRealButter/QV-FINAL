import React, { useEffect } from 'react';
import { Order } from '../types';
import Receipt from './Receipt';

interface CheckoutSuccessProps {
  order: Order;
  onClose: () => void;
  isProforma?: boolean;
}

const CheckoutSuccess: React.FC<CheckoutSuccessProps> = ({ order, onClose, isProforma = false }) => {
  useEffect(() => {
    if (window.navigator.vibrate) {
      window.navigator.vibrate([100, 50, 100]);
    }
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsApp = () => {
    const header = isProforma ? `*🧾 QUICKSERVE PROFORMA BILL*\n` : `*🧾 QUICKSERVE RECEIPT*\n`;
    const details = `*Order ID:* ${order.id}\n*Date:* ${new Date(order.timestamp).toLocaleString()}\n*Ref:* ${order.orderName || 'N/A'}\n*--------------------------*\n`;
    const items = order.items.map(i => `• ${i.qty}x ${i.name.toUpperCase()} — R${(i.qty * i.finalUnitPrice).toFixed(2)}`).join('\n');
    let adjustments = `\n*--------------------------*\n`;
    adjustments += `Subtotal: R${order.subtotal.toFixed(2)}\n`;
    if (order.discount > 0) adjustments += `Discount: -R${order.discount.toFixed(2)}\n`;
    if (order.tip > 0) adjustments += `Gratuity: R${order.tip.toFixed(2)}\n`;
    const total = `\n*TOTAL: R${order.total.toFixed(2)}*\n`;
    const payment = order.paymentType ? `_Paid via ${order.paymentType.toUpperCase()}_\n` : `_Status: UNSETTLED_\n`;
    const footer = `\n*--------------------------*\n_QuickServe Enterprise Terminal_`;
    const fullText = encodeURIComponent(header + details + items + adjustments + total + payment + footer);
    window.open(`https://wa.me/?text=${fullText}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/98 backdrop-blur-3xl flex flex-col items-center justify-center p-8 animate-in fade-in duration-500">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-16 items-center">
        
        {/* Receipt Preview - Elevated */}
        <div className="hidden lg:block h-[80vh] overflow-y-auto no-scrollbar rounded-[3.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8)] border border-white/5 bg-white scale-95 origin-center">
            <Receipt order={order} />
        </div>

        {/* Narrative & Actions */}
        <div className="flex flex-col gap-12 h-full justify-center">
            <div className="text-center lg:text-left space-y-6">
                <div className={`w-32 h-32 ${isProforma ? 'bg-indigo-500' : 'bg-emerald-500'} rounded-[3rem] flex items-center justify-center mx-auto lg:mx-0 shadow-[0_20px_50px_-10px] ${isProforma ? 'shadow-indigo-500/50' : 'shadow-emerald-500/50'} animate-bounce-short`}>
                   {isProforma ? (
                     <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                   ) : (
                     <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7"/></svg>
                   )}
                </div>
                <div>
                  <h2 className="text-7xl font-black text-white tracking-tighter leading-none mb-4">{isProforma ? 'Draft Ready' : `R${order.total.toFixed(0)} Paid`}</h2>
                  <p className="text-slate-400 text-xl font-medium opacity-60 leading-relaxed max-w-md">
                    {isProforma ? 'The proforma has been generated for client review and verification.' : `Transaction successful. Inventory has been updated and the digital ledger is synced.`}
                  </p>
                </div>
            </div>

            <div className="flex flex-col gap-5">
                <button 
                    onClick={handlePrint}
                    className="flex items-center justify-center gap-5 w-full py-8 bg-white text-black rounded-[2.5rem] font-black text-3xl transition-all active-press shadow-2xl hover:bg-slate-100 border-b-[10px] border-slate-300"
                >
                    <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>
                    PRINT RECEIPT
                </button>
                
                <button 
                    onClick={handleWhatsApp}
                    className="flex items-center justify-center gap-5 w-full py-7 bg-emerald-600/10 text-emerald-400 border-2 border-emerald-600/30 rounded-[2.5rem] font-black text-2xl hover:bg-emerald-600 hover:text-white transition-all active-press"
                >
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
                    SEND DIGITAL BILL
                </button>

                <button 
                    onClick={onClose}
                    className="w-full py-6 bg-slate-900 text-slate-500 rounded-[2.5rem] font-black uppercase tracking-[0.4em] text-sm hover:text-white transition-all border border-white/5 active-press mt-4"
                >
                    {isProforma ? 'RETURN TO CART' : 'NEXT TRANSACTION'}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSuccess;