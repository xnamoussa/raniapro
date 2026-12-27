import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useProducts, useCategories } from '@/hooks/useProducts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Trash2, Save } from 'lucide-react';

const empty = { name: '', price: '', stock: '', category_id: '', image_url: '', description: '' };

const StockManager = () => {
  const qc = useQueryClient();
  const { data: products } = useProducts();
  const { data: categories } = useCategories();
  const [form, setForm] = useState(empty);
  const [stockEdits, setStockEdits] = useState<Record<string, string>>({});
  const refresh = () => qc.invalidateQueries({ queryKey: ['products'] });

  const add = useMutation({
    mutationFn: async () => {
      const stock = parseInt(form.stock || '0', 10);
      const price = parseFloat(form.price);
      if (!form.name.trim() || isNaN(price) || price < 0) throw new Error('Nom et prix valides requis');
      const { error } = await supabase.from('products').insert({
        name: form.name.trim(), price, stock_quantity: Math.max(0, stock || 0), in_stock: stock > 0,
        category_id: form.category_id || null, image_url: form.image_url || null, description: form.description || null,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success('Produit ajouté'); setForm(empty); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateStock = useMutation({
    mutationFn: async ({ id, stock }: { id: string; stock: number }) => {
      const { error } = await supabase.from('products').update({ stock_quantity: stock, in_stock: stock > 0 }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success('Stock mis à jour'); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success('Produit supprimé'); refresh(); },
    onError: () => toast.error('Suppression impossible (produit lié à des commandes ?)'),
  });

  return (
    <div className="bg-background rounded-lg shadow-sm overflow-hidden">
      <div className="p-4 border-b">
        <h2 className="font-display text-xl font-semibold">Produits & Stock</h2>
      </div>
      <div className="p-4 grid gap-3 md:grid-cols-3 border-b">
        <Input placeholder="Nom du produit" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input type="number" placeholder="Prix (DT)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        <Input type="number" placeholder="Quantité en stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
        <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
          <SelectTrigger><SelectValue placeholder="Catégorie" /></SelectTrigger>
          <SelectContent>
            {categories?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Input placeholder="Lien de l'image (https://...)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
        <Input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <Button variant="rose" onClick={() => add.mutate()} disabled={add.isPending} className="md:col-span-3">
          <Plus size={16} className="mr-2" /> Ajouter le produit
        </Button>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produit</TableHead><TableHead>Catégorie</TableHead><TableHead>Prix</TableHead>
              <TableHead>Stock</TableHead><TableHead>Statut</TableHead><TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products?.map((p) => {
              const stock = (p as any).stock_quantity ?? 0;
              const edit = stockEdits[p.id] ?? String(stock);
              return (
                <TableRow key={p.id}>
                  <TableCell className="font-semibold">{p.name}</TableCell>
                  <TableCell>{p.category?.name ?? '—'}</TableCell>
                  <TableCell>{Number(p.price).toFixed(2)} DT</TableCell>
                  <TableCell>
                    <div className="flex gap-2 items-center">
                      <Input type="number" className="w-20" value={edit} onChange={(e) => setStockEdits({ ...stockEdits, [p.id]: e.target.value })} />
                      <Button size="sm" variant="outline" aria-label="Enregistrer le stock"
                        onClick={() => updateStock.mutate({ id: p.id, stock: Math.max(0, parseInt(edit || '0', 10) || 0) })}>
                        <Save size={14} />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    {stock > 0 ? <Badge>En stock</Badge> : <Badge variant="destructive">Rupture</Badge>}
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" aria-label="Supprimer" onClick={() => confirm('Supprimer ce produit ?') && remove.mutate(p.id)}>
                      <Trash2 size={14} />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {!products?.length && <p className="p-8 text-center text-muted-foreground">Aucun produit. Ajoutez votre première création ci-dessus.</p>}
      </div>
    </div>
  );
};

export default StockManager;
