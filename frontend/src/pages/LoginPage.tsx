import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useNavigate, Navigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

const schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(4, 'Senha mínima de 4 caracteres')
});

type FormValues = z.infer<typeof schema>;

const LoginPage: React.FC = () => {
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  if (isLoading) return <p role='status'>Carregando sessao...</p>;
  if (isAuthenticated) return <Navigate to='/' replace />;

  const onSubmit = async (values: FormValues) => {
    const ok = await login(values.email, values.password);
    if (ok) {
      toast({ title: 'Bem-vindo!', description: 'Login realizado com sucesso.' });
      navigate('/');
    } else {
      toast({ title: 'Erro de login', description: 'Credenciais inválidas.', variant: 'destructive' });
    }
  };

  return (
    <div className='min-h-screen flex items-center justify-center bg-background p-4'>
      <div className='w-full max-w-sm space-y-6'>
        <div className='text-center space-y-1'>
          <h1 className='text-2xl font-bold'>Portal de Tarefas</h1>
          <p className='text-sm text-muted-foreground'>Acesse com suas credenciais</p>
        </div>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <FormField name='email' control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type='email' placeholder='voce@empresa.com' autoComplete='email' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField name='password' control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Senha</FormLabel>
                <FormControl>
                  <Input type='password' placeholder='••••••••' autoComplete='current-password' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <Button type='submit' className='w-full' disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
        </Form>
        <p className='text-xs text-center text-muted-foreground'>© {new Date().getFullYear()} Portal de Tarefas</p>
      </div>
    </div>
  );
};

export default LoginPage;
