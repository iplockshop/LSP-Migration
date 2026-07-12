import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ArrowUpCircle, ArrowDownCircle, Edit2, Trash2 } from "lucide-react";

export default function TransactionList({ transactions, onEdit, onDelete }) {
  return (
    <div className="space-y-3">
      {transactions.map((transaction) => (
        <Card key={transaction.id} className="p-4 hover:shadow-md transition-shadow border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 flex-1">
              <div className={`p-3 rounded-xl ${
                transaction.type === 'income' ? 'bg-emerald-100' : 'bg-rose-100'
              }`}>
                {transaction.type === 'income' ? (
                  <ArrowUpCircle className="w-6 h-6 text-emerald-600" />
                ) : (
                  <ArrowDownCircle className="w-6 h-6 text-rose-600" />
                )}
              </div>
              
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900">{transaction.description}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="text-xs">
                    {transaction.category.replace(/_/g, ' ')}
                  </Badge>
                  <span className="text-sm text-slate-500">
                    {format(new Date(transaction.date), 'MMM d, yyyy')}
                  </span>
                </div>
                {transaction.notes && (
                  <p className="text-sm text-slate-600 mt-1">{transaction.notes}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <p className={`font-bold text-xl ${
                transaction.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
              }`}>
                {transaction.type === 'income' ? '+' : '-'}${transaction.amount.toFixed(2)}
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" size="icon" onClick={() => onEdit(transaction)}>
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => onDelete(transaction.id)}>
                  <Trash2 className="w-4 h-4 text-rose-500" />
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ))}
      {transactions.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-500">No transactions found</p>
        </div>
      )}
    </div>
  );
}