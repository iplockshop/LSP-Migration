import React from "react";

export default function CustomerTableDemo() {
  const customers = [
    {
      id: "1001",
      name: "John Anderson",
      address: "1234 Westminster Boulevard, Apartment 567, Building C, Oak Park Shopping District, Los Angeles, California 90001, United States of America",
      email: "john.anderson@email.com",
      notes: "Preferred customer - Always pays on time"
    },
    {
      id: "1002",
      name: "Sarah Martinez",
      address: "789 Oak Street, Suite 12, New York, NY 10001",
      email: "sarah.martinez@business.com",
      notes: "VIP client - Requires 24-hour emergency service availability. Has master key access codes for entire building complex. Contact building manager before scheduling any service appointments. Prefers morning appointments between 8 AM and 10 AM only."
    },
    {
      id: "1003",
      name: "Michael Chen",
      address: "456 Technology Park Avenue, Research Triangle, Building 7, Floor 3, Suite 305, Innovation District, San Francisco, California 94102",
      email: "m.chen@techcorp.io",
      notes: "Corporate account - Net 30 payment terms. Requires detailed invoices with itemized labor and parts. All work must be scheduled through facilities management department. Security clearance required for building access. Reference purchase order #PO-2024-5678 for all billing."
    },
    {
      id: "1004",
      name: "Emily Rodriguez",
      address: "321 Maple Drive, Boston, MA 02101",
      email: "emily.r@homemail.com",
      notes: "Residential customer - Credit card on file"
    },
    {
      id: "1005",
      name: "David Thompson",
      address: "9876 Industrial Boulevard, Warehouse Complex D, Unit 234, Loading Dock 5, Manufacturing District, Chicago, Illinois 60601",
      email: "d.thompson@warehouse.net",
      notes: "Industrial client - After-hours access available. Multiple locks installed. Requires annual maintenance contract review in December."
    },
    {
      id: "1006",
      name: "Lisa Wang",
      address: "88 Pine St, Seattle, WA 98101",
      email: "lwang@email.com",
      notes: "New customer"
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Compact Customer Table Demo</h1>
          <p className="text-gray-600">Hover over any cell to see the full content</p>
        </div>

        {/* Compact Table */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200">
          <table className="w-full" style={{ tableLayout: 'fixed' }}>
            {/* Column definitions for fixed widths */}
            <colgroup>
              <col style={{ width: '8%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '30%' }} />
              <col style={{ width: '20%' }} />
              <col style={{ width: '24%' }} />
            </colgroup>
            
            {/* Table Header */}
            <thead>
              <tr className="bg-gray-100 border-b border-gray-200">
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Address
                </th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Notes
                </th>
              </tr>
            </thead>
            
            {/* Table Body */}
            <tbody className="divide-y divide-gray-200">
              {customers.map((customer, index) => (
                <tr key={customer.id} className="hover:bg-gray-50">
                  <td 
                    className="px-3 py-2 text-sm text-gray-900 truncate cursor-help hover:bg-blue-50 transition-colors"
                    title={customer.id}
                    style={{ 
                      whiteSpace: 'nowrap', 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis',
                      maxWidth: 0
                    }}
                  >
                    {customer.id}
                  </td>
                  <td 
                    className="px-3 py-2 text-sm font-medium text-gray-900 truncate cursor-help hover:bg-blue-50 transition-colors"
                    title={customer.name}
                    style={{ 
                      whiteSpace: 'nowrap', 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis',
                      maxWidth: 0
                    }}
                  >
                    {customer.name}
                  </td>
                  <td 
                    className="px-3 py-2 text-sm text-gray-700 truncate cursor-help hover:bg-blue-50 transition-colors"
                    title={customer.address}
                    style={{ 
                      whiteSpace: 'nowrap', 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis',
                      maxWidth: 0
                    }}
                  >
                    {customer.address}
                  </td>
                  <td 
                    className="px-3 py-2 text-sm text-blue-600 truncate cursor-help hover:bg-blue-50 transition-colors"
                    title={customer.email}
                    style={{ 
                      whiteSpace: 'nowrap', 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis',
                      maxWidth: 0
                    }}
                  >
                    {customer.email}
                  </td>
                  <td 
                    className="px-3 py-2 text-sm text-gray-600 truncate cursor-help hover:bg-blue-50 transition-colors"
                    title={customer.notes}
                    style={{ 
                      whiteSpace: 'nowrap', 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis',
                      maxWidth: 0
                    }}
                  >
                    {customer.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">💡 How to use this table:</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• <strong>Hover</strong> over any cell to see the full content in a tooltip</li>
            <li>• <strong>Truncated text</strong> is indicated by an ellipsis (...)</li>
            <li>• The table maintains a <strong>compact single-line layout</strong> for maximum information density</li>
            <li>• Cell backgrounds change to light blue on hover to indicate interactive areas</li>
          </ul>
        </div>

        {/* Statistics */}
        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
            <div className="text-sm text-gray-600">Total Customers</div>
            <div className="text-2xl font-bold text-gray-900">{customers.length}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
            <div className="text-sm text-gray-600">Rows with Truncation</div>
            <div className="text-2xl font-bold text-blue-600">5</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
            <div className="text-sm text-gray-600">Space Saved</div>
            <div className="text-2xl font-bold text-green-600">~60%</div>
          </div>
        </div>
      </div>
    </div>
  );
}