import { useMemo, useState } from 'react';
import { PlusIcon, TagIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { CategoryFormDialog } from '@/components/categories/CategoryFormDialog';
import { useCategories } from '@/hooks/useCategories';
import type { Category, CategoryType } from '@/types/api';

function CategoryTree({ categories }: { categories: Category[] }) {
  const topLevel = categories.filter((c) => !c.parentId);
  const childrenByParent = useMemo(() => {
    const map = new Map<string, Category[]>();
    for (const category of categories) {
      if (!category.parentId) continue;
      const list = map.get(category.parentId) ?? [];
      list.push(category);
      map.set(category.parentId, list);
    }
    return map;
  }, [categories]);

  if (topLevel.length === 0) {
    return <EmptyState icon={TagIcon} title="No categories yet" />;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {topLevel.map((parent) => (
        <Card key={parent.id}>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-foreground">
              {parent.name}
              {!parent.userId && (
                <Badge variant="outline" className="text-[10px]">
                  System
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(childrenByParent.get(parent.id) ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No subcategories</p>
            ) : (
              <ul className="space-y-1 text-sm text-muted-foreground">
                {childrenByParent.get(parent.id)!.map((child) => (
                  <li key={child.id}>{child.name}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function CategoriesPage() {
  const { data: categories, isLoading, isError, error, refetch } = useCategories();
  const [formOpen, setFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<CategoryType>('EXPENSE');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Categories</h1>
          <p className="text-sm text-muted-foreground">
            Organize transactions with income and expense categories.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <PlusIcon />
          Add category
        </Button>
      </div>

      {isLoading && <LoadingState rows={3} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && categories && (
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as CategoryType)}>
          <TabsList>
            <TabsTrigger value="EXPENSE">Expense</TabsTrigger>
            <TabsTrigger value="INCOME">Income</TabsTrigger>
          </TabsList>
          <TabsContent value="EXPENSE" className="mt-4">
            <CategoryTree categories={categories.filter((c) => c.type === 'EXPENSE')} />
          </TabsContent>
          <TabsContent value="INCOME" className="mt-4">
            <CategoryTree categories={categories.filter((c) => c.type === 'INCOME')} />
          </TabsContent>
        </Tabs>
      )}

      <CategoryFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
