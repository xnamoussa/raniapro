import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { toast } from 'sonner';
import { Lock } from 'lucide-react';

const authSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Mot de passe minimum 6 caractères'),
});

type AuthFormData = z.infer<typeof authSchema>;

const Auth = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  useEffect(() => {
    const handle = async (userId: string | undefined, email: string | undefined) => {
      if (!userId) { setUserEmail(null); return; }
      const { data } = await supabase.rpc('has_role', { _user_id: userId, _role: 'admin' });
      if (data) navigate('/admin');
      else setUserEmail(email ?? '');
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => handle(session?.user?.id, session?.user?.email), 0);
    });
    supabase.auth.getUser().then(({ data: { user } }) => handle(user?.id, user?.email));
    return () => subscription.unsubscribe();
  }, [navigate]);

  const form = useForm<AuthFormData>({
    resolver: zodResolver(authSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: AuthFormData) => {
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        });
        if (error) throw error;
        toast.success('Connexion réussie');
      } else {
        const { error } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        setCheckEmail(true);
        toast.success('Compte créé ! Vérifiez votre email pour le confirmer.');
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      if (error.message.includes('already registered')) {
        toast.error('Cet email est déjà utilisé');
      } else if (error.message.includes('Invalid login')) {
        toast.error('Email ou mot de passe incorrect');
      } else {
        toast.error(error.message || 'Erreur de connexion');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Mon compte - Papillonia</title>
      </Helmet>
      
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8 text-secondary" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-foreground">
              {isLogin ? 'Connexion' : 'Créer un compte'}
            </h1>
            <p className="text-muted-foreground mt-2">
              {isLogin ? 'Connectez-vous à votre espace Papillonia' : 'Rejoignez Papillonia en quelques secondes'}
            </p>
          </div>

          {userEmail !== null ? (
            <div className="bg-card rounded-lg shadow-elegant p-6 text-center space-y-4">
              <p>Connectée en tant que <strong>{userEmail}</strong></p>
              <Button variant="rose" className="w-full" onClick={() => navigate('/collection')}>Voir la collection</Button>
              <Button variant="outline" className="w-full" onClick={() => supabase.auth.signOut()}>Déconnexion</Button>
            </div>
          ) : checkEmail ? (
            <div className="bg-card rounded-lg shadow-elegant p-6 text-center space-y-4">
              <p>Un email de confirmation vous a été envoyé. Cliquez sur le lien pour activer votre compte, puis connectez-vous.</p>
              <Button variant="outline" onClick={() => { setCheckEmail(false); setIsLogin(true); }}>Se connecter</Button>
            </div>
          ) : (
          <div className="bg-card rounded-lg shadow-elegant p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="vous@email.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mot de passe</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  variant="rose" 
                  className="w-full" 
                  size="lg"
                  disabled={loading}
                >
                  {loading ? 'Chargement...' : (isLogin ? 'Se connecter' : 'Créer le compte')}
                </Button>
              </form>
            </Form>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-sm text-secondary hover:underline"
              >
                {isLogin ? "Pas encore de compte ? Créer un compte" : "Déjà un compte ? Se connecter"}
              </button>
            </div>
          </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Auth;
