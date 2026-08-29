import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCardIcon, PlusIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { JsonImportExport } from '@/components/shared/JsonImportExport';
import { CreditCardFormDialog } from '@/components/credit-cards/CreditCardFormDialog';
import { UtilizationMeter } from '@/components/credit-cards/UtilizationMeter';
import { useCreateCreditCard, useCreditCards } from '@/hooks/useCreditCards';
import { CREDIT_CARD_IMPORT_TEMPLATE, parseCreditCardRow } from '@/lib/importSchemas';
import { formatMoney } from '@/lib/money';

export default function CreditCardsPage() {
  const { data: cards, isLoading, isError, error, refetch } = useCreditCards();
  const createCreditCard = useCreateCreditCard();
  const [formOpen, setFormOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Credit Cards</h1>
          <p className="text-sm text-muted-foreground">
            Outstanding balance, limits, and utilization.
          </p>
        </div>
        <div className="flex gap-2">
          <JsonImportExport
            entityLabelPlural="credit cards"
            template={CREDIT_CARD_IMPORT_TEMPLATE}
            importRow={async (row) => {
              const payload = parseCreditCardRow(row);
              await createCreditCard.mutateAsync(payload);
              return payload.name;
            }}
          />
          <Button onClick={() => setFormOpen(true)}>
            <PlusIcon />
            Add credit card
          </Button>
        </div>
      </div>

      {isLoading && <LoadingState rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && cards?.length === 0 && (
        <EmptyState
          icon={CreditCardIcon}
          title="No credit cards yet"
          description="Add a credit card to track outstanding balance and utilization."
          action={
            <Button size="sm" onClick={() => setFormOpen(true)}>
              <PlusIcon />
              Add credit card
            </Button>
          }
        />
      )}

      {!isLoading && !isError && cards && cards.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <Link key={card.id} to={`/credit-cards/${card.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-foreground">
                    <span className="font-medium">{card.account.name}</span>
                    {card.snapshot.isOverLimit && <Badge variant="destructive">Over limit</Badge>}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-2xl font-semibold tabular-nums">
                      {formatMoney(card.snapshot.outstanding)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      of {formatMoney(card.snapshot.creditLimit)} limit
                    </p>
                  </div>
                  <UtilizationMeter percent={card.snapshot.utilizationPercent} />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{card.snapshot.utilizationPercent.toFixed(0)}% utilized</span>
                    <span>Due day {card.paymentDueDate}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <CreditCardFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
