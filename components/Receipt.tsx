
import React from 'react';
import { Order } from '../types';

interface ReceiptProps {
  order: Order;
}

const Receipt: React.FC<ReceiptProps> = ({ order }) => {
  return (
    <div id="receipt-print-area" className="receipt-content bg-white text-black p-8 font-mono max-w-[80mm] mx-auto leading-tight selection:bg-none">
      <div className="text-center mb-10">
        <div className="w-16 h-16 bg-black text-white rounded-2xl flex items-center justify-center mx-auto mb-6 text-3xl font-black">
          Q
        </div>
        <h1 className="text-2xl font-black uppercase tracking-tighter leading-none mb-1">QUICKSERVE</h1>
        <p className="text-[9px] font-bold tracking-[0.4em] uppercase opacity-60">Gastronomy Terminal</p>
        <div className="mt-8 space-y-1.5 text-[9px] uppercase font-bold">
          <p>Victoria Wharf, Cape Town</p>
          <p>VAT REG: 4560123987</p>
          <p className="pt-3 border-t border-black/10 mt-3 font-black">
            {order.orderName ? `REF: ${order.orderName.toUpperCase()}` : `ORDER: #${order.id.slice(-6)}`}
          </p>
        </div>
      </div>

      <div className="border-t border-b border-black py-3 mb-8">
        <div className="flex justify-between text-[10px] font-black uppercase tracking-tighter">
          <span>{order.paymentType ? `TXN: ${order.id.slice(-8)}` : 'PROFORMA'}</span>
          <span>
            {new Date(order.timestamp).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      <table className="w-full text-[10px] mb-8 border-collapse">
        <thead>
          <tr className="border-b-2 border-black">
            <th className="text-left py-2 font-black uppercase tracking-tighter">Item</th>
            <th className="text-center py-2 font-black uppercase w-8">Qty</th>
            <th className="text-right py-2 font-black uppercase w-20">Price</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {order.items.map(item => (
            <tr key={item.cartId}>
              <td className="py-3 pr-2 font-bold uppercase text-[9px] leading-tight">
                {item.name}
                {item.selectedVariant && <div className="text-[8px] opacity-60 font-medium">[{item.selectedVariant.name}]</div>}
                {item.selectedAddons.map(a => <div key={a.id} className="text-[8px] opacity-60 font-medium">+ {a.name}</div>)}
              </td>
              <td className="text-center py-3">{item.qty}</td>
              <td className="text-right py-3 font-bold tabular-nums">R{(item.qty * item.finalUnitPrice).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="border-t-2 border-black pt-5 space-y-2 text-[11px] font-bold">
        <div className="flex justify-between items-center opacity-60">
          <span className="uppercase tracking-tight">Subtotal</span>
          <span className="tabular-nums">R{order.subtotal.toFixed(2)}</span>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between items-center italic text-gray-500">
            <span className="uppercase tracking-tight">Discount</span>
            <span className="tabular-nums">-R{order.discount.toFixed(2)}</span>
          </div>
        )}
        {order.tip > 0 && (
          <div className="flex justify-between items-center">
            <span className="uppercase tracking-tight">Service Tip</span>
            <span className="tabular-nums">R{order.tip.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between items-center font-black text-sm border-t-2 border-black mt-4 pt-4">
          <span className="uppercase tracking-tighter text-base">Total</span>
          <span className="text-2xl tabular-nums tracking-tighter">R{order.total.toFixed(2)}</span>
        </div>
      </div>

      <div className="mt-10 space-y-2 text-[9px] border-t border-black/5 pt-5">
        <div className="flex justify-between font-bold">
          <span className="uppercase tracking-[0.2em] opacity-50">Tender:</span>
          <span className="uppercase tracking-[0.2em]">{order.paymentType || 'CASH'}</span>
        </div>
        {order.changeDue !== undefined && order.changeDue > 0 && (
          <div className="flex justify-between font-bold">
            <span className="uppercase tracking-[0.2em] opacity-50">Change:</span>
            <span className="uppercase tracking-[0.2em]">R{order.changeDue.toFixed(2)}</span>
          </div>
        )}
      </div>

      <div className="mt-16 text-center space-y-4">
        <p className="text-[10px] font-black uppercase tracking-[0.4em]">Pleasure Serving You</p>
        <div className="flex items-center justify-center gap-4 pt-8 border-t border-gray-100 grayscale opacity-20">
          <div className="h-[0.5px] bg-black flex-1"></div>
          <span className="text-[7px] font-black uppercase tracking-[0.5em] whitespace-nowrap">
            Powered by QuickServe
          </span>
          <div className="h-[0.5px] bg-black flex-1"></div>
        </div>
      </div>
    </div>
  );
};

export default Receipt;
