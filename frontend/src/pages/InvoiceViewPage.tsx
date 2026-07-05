import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer, AlertTriangle } from 'lucide-react';
import { useApp, api } from '../context/AppContext';
import { companyInfo } from '../types';

export default function InvoiceViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [invoiceData, setInvoiceData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadInvoiceDetails() {
      try {
        const res = await api.get(`/invoices/${id}`);
        setInvoiceData(res.data);
      } catch (err) {
        console.error('Failed to load invoice:', err);
      } finally {
        setLoading(false);
      }
    }

    loadInvoiceDetails();
  }, [id]);

  useEffect(() => {
    if (invoiceData && searchParams.get('print') === 'true') {
      const invoiceNumber = invoiceData.invoice?.number || 'FACTURE';
      const originalTitle = document.title;
      document.title = `FACTURE_${invoiceNumber}`;
      setTimeout(() => {
        window.print();
        setTimeout(() => {
          document.title = originalTitle;
        }, 1000);
      }, 500);
    }
  }, [invoiceData, searchParams]);

  if (loading) {
    return <div className="text-center text-gray-600 py-12">Chargement du détail de la facture...</div>;
  }

  if (!invoiceData) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3">
        <AlertTriangle className="w-6 h-6" />
        <span>Erreur : Facture introuvable.</span>
      </div>
    );
  }

  const { invoice, items, references } = invoiceData;

  // Helper functions
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount) + ' MAD';
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('fr-MA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  // Calculate totals from items to ensure accuracy
  const subtotal = items.reduce((sum: number, item: any) => sum + item.total, 0);
  
  const rgBase = items.filter((item: any) => item.rg).reduce((sum: number, item: any) => sum + item.total, 0);
  const taxRegional = rgBase * ((invoice.rg_percentage || 3) / 100);
  
  const tva20Base = items.filter((item: any) => item.taxable && !item.tva_10).reduce((sum: number, item: any) => sum + item.total, 0);
  const tva20 = tva20Base * ((invoice.tva_percentage || 20) / 100);
  
  const tva10Base = items.filter((item: any) => item.tva_10).reduce((sum: number, item: any) => sum + item.total, 0);
  const tva10 = tva10Base * 0.10;
  
  const totalTTC = subtotal + taxRegional + tva20 + tva10;

  // Format amount in words
  const formatAmountInWords = (amount: number) => {
    const num = Math.round(amount);
    if (num < 1000) return `${num} Dirhams`;
    if (num < 10000) return `${Math.floor(num / 1000)} mille ${num % 1000} Dirhams`;
    return `${Math.floor(num / 1000)} mille ${num % 1000} Dirhams`;
  };

  const handlePrint = () => {
    const invoiceNumber = invoice?.number || 'FACTURE';
    const originalTitle = document.title;
    document.title = `FACTURE_${invoiceNumber}`;
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8 print:bg-white print:p-0">
      {/* Top action header (no print) */}
      <div className="max-w-4xl mx-auto mb-6 no-print">
        <div className="flex justify-between items-center">
          <button
            onClick={() => navigate('/invoices')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour aux factures</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition shadow-md cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer (PDF)</span>
          </button>
        </div>
      </div>

      {/* Invoice content – A4 format */}
      <div 
        className="invoice-print-content relative mx-auto w-full bg-white p-8 shadow-lg print:mx-0 print:shadow-none print:max-w-full print:bg-white print:w-full print:p-8" 
        style={{ minHeight: 'auto' }}
      >
        {/* Main content wrapper */}
        <div className="print-main-content">
          {/* HEADER */}
         <div className="mb-8 border-b-2 border-gray-300 pb-5 print:border-gray-300">
  <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
    <div className="flex-1">
      <div className="mb-5">
        <img
          src="/excel-logo.png"
          alt="Excel Clearance Logo"
          className="w-[300px] h-auto object-contain print:w-[300px] print:h-auto"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>
    </div>
    
    <div className="text-right mt-10 sm:mt-16">
      <p className="mb-2 text-xs font-semibold uppercase text-gray-600 print:text-gray-600">
        Facturé à:
      </p>
      <p className="font-semibold text-gray-900 print:text-black">
        {invoice.client_name}
      </p>
      {invoice.client_ice && (
        <p className="text-xs text-gray-600 print:text-gray-600">
          ICE: {invoice.client_ice}
        </p>
      )}
    </div>
  </div>

  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
    <div>
      <p className="font-semibold text-gray-900 print:text-black">
        RC: {companyInfo.rc}
      </p>
      <p className="text-gray-600 print:text-gray-600">
        IF: {companyInfo.if}
      </p>
      <p className="text-gray-600 print:text-gray-600">
        TP: {companyInfo.tp}
      </p>
    </div>
    <div>
      <p className="font-semibold text-gray-900 print:text-black">
        CNSS: {companyInfo.cnss}
      </p>
      <p className="text-gray-600 print:text-gray-600">
        ICE: {companyInfo.ice}
      </p>
    </div>
    <div className="sm:text-right">
      <p className="font-semibold text-gray-900 print:text-black">
        Date: <span className="font-normal">{formatDate(invoice.date)}</span>
      </p>
    </div>
  </div>
</div>
          {/* CLIENT INFO */}
          <div className="mb-8 grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div>
              <p className="text-2xl font-bold text-blue-600 print:text-blue-600">
                FACTURE
              </p>
              <p className="text-sm font-medium text-gray-600 print:text-gray-600">
                N° {invoice.number}
              </p>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-gray-600 print:text-gray-600">
                Références:
              </p>
              <div className="text-xs text-gray-600 print:text-gray-600">
                {references?.dum && <p>DUM: {references.dum}</p>}
                {references?.rtc && <p>TC: {references.rtc}</p>}
                {references?.poids && <p>Poids: {references.poids}</p>}
                {references?.bl && <p>BL: {references.bl}</p>}
                {references?.bureau && <p>Bureau: {references.bureau}</p>}
              </div>
            </div>
          </div>

          {/* ITEMS TABLE */}
          <div className="mb-8 overflow-x-auto">
            <table className="w-full min-w-[400px] border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-300 print:border-gray-300">
                  <th className="py-2 text-left text-xs font-semibold uppercase text-gray-900 print:text-black">
                    Désignation
                  </th>
                  <th className="py-2 text-right text-xs font-semibold uppercase text-gray-900 print:text-black">
                    Montants Non Taxables (MAD)
                  </th>
                  <th className="py-2 text-right text-xs font-semibold uppercase text-gray-900 print:text-black">
                    Montants Taxables (MAD)
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item: any, idx: number) => {
                  const isItemTaxable = item.taxable === true || String(item.taxable).toLowerCase() === 'true' || (item.taxable as any) === 1;
                  const isItemTva10 = item.tva_10 === true || String(item.tva_10).toLowerCase() === 'true' || (item.tva_10 as any) === 1;

                  return (
                    <tr key={idx} className="border-b border-gray-200 print:border-gray-200">
                      <td className="py-3 text-sm text-gray-900 print:text-black">
                        {item.service}
                        {isItemTva10 && <span className="font-semibold text-blue-600 print:text-blue-600 ml-1 text-xs">(TVA 10%)</span>}
                      </td>
                      <td className="py-3 text-right text-sm text-gray-900 print:text-black">
                        {!isItemTaxable ? formatCurrency(item.total) : '-'}
                      </td>
                      <td className="py-3 text-right text-sm font-semibold text-gray-900 print:text-black">
                        {isItemTaxable ? formatCurrency(item.total) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* TOTALS - Updated with TVA 10% */}
          <div className="mb-8 flex justify-end">
            <div className="w-full max-w-xs">
              <div className="space-y-2 border-t-2 border-gray-300 pt-4 print:border-gray-300">
                <div className="flex justify-between text-sm text-gray-600 print:text-gray-600">
                  <span>Sous-total HT:</span>
                  <span className="font-semibold text-gray-900 print:text-black">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                
                {taxRegional > 0 && (
                  <div className="flex justify-between text-sm text-gray-600 print:text-gray-600">
                    <span>Taxe Régionale (RG - {invoice.rg_percentage || 3}%):</span>
                    <span className="font-semibold text-gray-900 print:text-black">
                      {formatCurrency(taxRegional)}
                    </span>
                  </div>
                )}
                
                {tva20 > 0 && (
                  <div className="flex justify-between text-sm text-gray-600 print:text-gray-600">
                    <span>TVA Standard ({invoice.tva_percentage || 20}%):</span>
                    <span className="font-semibold text-gray-900 print:text-black">
                      {formatCurrency(tva20)}
                    </span>
                  </div>
                )}
                
                {tva10 > 0 && (
                  <div className="flex justify-between text-sm text-gray-600 print:text-gray-600">
                    <span>TVA Réduite (10%):</span>
                    <span className="font-semibold text-gray-900 print:text-black">
                      {formatCurrency(tva10)}
                    </span>
                  </div>
                )}

                <div className="border-t-2 border-gray-300 pt-2 print:border-gray-300">
                  <div className="flex justify-between text-lg font-bold text-gray-900 print:text-black">
                    <span>Total TTC:</span>
                    <span className="text-blue-600 print:text-blue-600">
                      {formatCurrency(totalTTC)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER - Always at bottom of A4 page */}
        <div className="print-footer border-t-2 border-gray-300 pt-6 text-center text-xs text-gray-600 print:border-gray-300 print:text-gray-600">
          <p className="font-bold">
            Arrêter la facture à la Somme de {formatAmountInWords(totalTTC)}
          </p>
          
          <div className="mt-3 space-y-1">
            <p>
              {companyInfo.address}
              <br />
              Tél : {companyInfo.phone} - E-mail : {companyInfo.email}
            </p>
            <p>
              R.C : {companyInfo.rc} - IF : {companyInfo.if} - T.P : {companyInfo.tp} - CNSS : {companyInfo.cnss} - ICE : {companyInfo.ice}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}