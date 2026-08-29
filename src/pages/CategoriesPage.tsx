import { useEffect, useMemo, useRef, useState } from 'react';
import { PlusIcon, TagIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/QueryStates';
import { JsonImportExport } from '@/components/shared/JsonImportExport';
import { CategoryFormDialog } from '@/components/categories/CategoryFormDialog';
import { useCategories, useCreateCategory } from '@/hooks/useCategories';
import { CATEGORY_IMPORT_TEMPLATE, parseCategoryRow } from '@/lib/importSchemas';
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
  const createCategory = useCreateCategory();
  const [formOpen, setFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<CategoryType>('EXPENSE');

  // Kept up to date so a parent category created earlier in the SAME import
  // batch is resolvable by a later row referencing it by name, without
  // waiting on a refetch.
  const categoriesRef = useRef<Category[]>([]);
  useEffect(() => {
    categoriesRef.current = categories ?? [];
  }, [categories]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Categories</h1>
          <p className="text-sm text-muted-foreground">
            Organize transactions with income and expense categories.
          </p>
        </div>
        <div className="flex gap-2">
          <JsonImportExport
            entityLabelPlural="categories"
            template={CATEGORY_IMPORT_TEMPLATE}
            importRow={async (row) => {
              const payload = parseCategoryRow(row, categoriesRef.current);
              const created = await createCategory.mutateAsync(payload);
              categoriesRef.current = [...categoriesRef.current, created];
              return created.name;
            }}
          />
          <Button onClick={() => setFormOpen(true)}>
            <PlusIcon />
            Add category
          </Button>
        </div>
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
