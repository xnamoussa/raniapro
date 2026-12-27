import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Order, OrderWithItems, CartItem } from '@/types';
import { toast } from 'sonner';

export const useOrders = () => {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as OrderWithItems[];
    },
  });
};

interface CreateOrderData {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_address: string;
  customer_city: string;
  notes?: string;
  items: CartItem[];
  delivery_fee: number;
  promo_code: string | null;
  discount_amount: number;
}

export const useCreateOrder = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (orderData: CreateOrderData) => {
      const subtotal = orderData.items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      );
      const totalAmount = subtotal + orderData.delivery_fee - orderData.discount_amount;
      
      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          customer_name: orderData.customer_name,
          customer_email: orderData.customer_email,
          customer_phone: orderData.customer_phone,
          customer_address: orderData.customer_address,
          customer_city: orderData.customer_city,
          notes: orderData.notes,
          total_amount: totalAmount,
          delivery_fee: orderData.delivery_fee,
          promo_code: orderData.promo_code,
          discount_amount: orderData.discount_amount,
          payment_method: 'cash_on_delivery',
          status: 'pending',
        })
        .select()
        .single();
      
      if (orderError) throw orderError;
      
      // Create order items
      const orderItems = orderData.items.map(item => ({
        order_id: order.id,
        product_id: item.product.id,
        product_name: item.product.name,
        product_price: item.product.price,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
      }));
      
      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);
      
      if (itemsError) throw itemsError;

      // Increment promo code usage if used
      if (orderData.promo_code) {
        const { data: promo } = await supabase
          .from('promo_codes')
          .select('current_uses')
          .eq('code', orderData.promo_code)
          .single();
        
        if (promo) {
          await supabase
            .from('promo_codes')
            .update({ current_uses: promo.current_uses + 1 })
            .eq('code', orderData.promo_code);
        }
      }
      
      // Send confirmation emails via edge function
      try {
        await supabase.functions.invoke('send-order-email', {
          body: {
            orderId: order.id,
            customerEmail: orderData.customer_email,
            customerName: orderData.customer_name,
            customerPhone: orderData.customer_phone,
            customerAddress: orderData.customer_address,
            customerCity: orderData.customer_city,
            items: orderData.items.map(item => ({
              name: item.product.name,
              price: item.product.price,
              quantity: item.quantity,
              size: item.size,
              color: item.color,
            })),
            subtotal,
            deliveryFee: orderData.delivery_fee,
            discountAmount: orderData.discount_amount,
            promoCode: orderData.promo_code,
            totalAmount,
          },
        });
      } catch (e) {
        console.error('Failed to send email:', e);
      }
      
      return order as Order;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Commande créée avec succès!');
    },
    onError: (error) => {
      console.error('Order error:', error);
      toast.error('Erreur lors de la création de la commande');
    },
  });
};

export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: string }) => {
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)
        .select()
        .single();
      
      if (error) throw error;
      return data as Order;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Statut mis à jour');
    },
    onError: () => {
      toast.error('Erreur lors de la mise à jour');
    },
  });
};
