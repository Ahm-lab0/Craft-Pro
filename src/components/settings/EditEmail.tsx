import { useState } from 'react';
import { useAuthContext } from '@/contexts/auth-context';
import { updateEmail, User } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useForm } from "react-hook-form";
import {z} from 'zod'
import { Input } from '@/components/ui/input';
import { zodResolver } from "@hookform/resolvers/zod"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage} from '@/components/ui/form'

const emailSchema = z.object({
    email: z.string().email({ message: "Please enter a valid email address." }),
})
type emailSchemaType = z.infer<typeof emailSchema>;

const EmailChangeForm = () => {
  const { user } = useAuthContext();
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);

  const form = useForm<emailSchemaType>({
    resolver: zodResolver(emailSchema),
    defaultValues: {
        email: user?.email ?? ""
    }
  })

  const onSubmit = async (data: emailSchemaType) => {
    if (!user) return;
      setIsLoading(true);
    try {
      await updateEmail(user, data.email);
      toast({
        title: 'Email Updated',
        description: 'Your email has been successfully updated.',
      });
      setShowForm(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update email.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
        {showForm ? (
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>New Email</FormLabel>
                                <FormControl>
                                    <Input placeholder="Enter new email" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <div className='flex gap-2'>
                        <Button type="submit" isLoading={isLoading}>Save</Button>
                        <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
                    </div>
                </form>
            </Form>
      ) : (
        <Button variant="outline" onClick={() => setShowForm(true)}>Change Email</Button>
      )}
    </div>
  );
};

export default EmailChangeForm;