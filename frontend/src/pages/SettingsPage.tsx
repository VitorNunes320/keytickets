import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Settings,
  Bell,
  Shield,
  Database,
  Mail,
  Palette,
  Clock,
  Users,
  AlertCircle,
  Save,
  RotateCcw
} from "lucide-react";

export default function SettingsPage() {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <main className="flex-1">
          <div className="flex-1 space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <SidebarTrigger showOnlyWhenCollapsed={false} />
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
                  <p className="text-muted-foreground">
                    Gerencie as configurações gerais do sistema de tickets
                  </p>
                </div>
              </div>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Esta tela ainda nao salva configuracoes. Os controles abaixo nao alteram as protecoes do sistema.
              </AlertDescription>
            </Alert>

            <Tabs defaultValue="general" className="space-y-6">
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="general" className="gap-2">
                  <Settings className="h-4 w-4" />
                  Geral
                </TabsTrigger>
                <TabsTrigger value="notifications" className="gap-2">
                  <Bell className="h-4 w-4" />
                  Notificações
                </TabsTrigger>
                <TabsTrigger value="security" className="gap-2">
                  <Shield className="h-4 w-4" />
                  Segurança
                </TabsTrigger>
                <TabsTrigger value="integrations" className="gap-2">
                  <Database className="h-4 w-4" />
                  Integrações
                </TabsTrigger>
                <TabsTrigger value="appearance" className="gap-2">
                  <Palette className="h-4 w-4" />
                  Aparência
                </TabsTrigger>
                <TabsTrigger value="workflow" className="gap-2">
                  <Clock className="h-4 w-4" />
                  Workflow
                </TabsTrigger>
              </TabsList>

              {/* Configurações Gerais */}
              <TabsContent value="general">
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Informações da Empresa</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="company-name">Nome da Empresa</Label>
                        <Input id="company-name" defaultValue="Empresa LTDA" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="company-email">Email Corporativo</Label>
                        <Input id="company-email" type="email" defaultValue="contato@empresa.com" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="company-phone">Telefone</Label>
                        <Input id="company-phone" defaultValue="+55 (11) 9999-9999" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="company-website">Website</Label>
                        <Input id="company-website" defaultValue="https://empresa.com" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Configurações do Sistema</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="system-name">Nome do Sistema</Label>
                        <Input id="system-name" defaultValue="KeyTickets" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="default-language">Idioma Padrão</Label>
                        <Select defaultValue="pt-BR">
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pt-BR">Português (Brasil)</SelectItem>
                            <SelectItem value="en-US">English (US)</SelectItem>
                            <SelectItem value="es-ES">Español</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="timezone">Fuso Horário</Label>
                        <Select defaultValue="America/Sao_Paulo">
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="America/Sao_Paulo">Brasília (UTC-3)</SelectItem>
                            <SelectItem value="America/New_York">New York (UTC-5)</SelectItem>
                            <SelectItem value="Europe/London">London (UTC+0)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Notificações */}
              <TabsContent value="notifications">
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Notificações por Email</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Novo ticket criado</Label>
                          <p className="text-sm text-muted-foreground">
                            Notificar quando um novo ticket for criado
                          </p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Ticket atribuído</Label>
                          <p className="text-sm text-muted-foreground">
                            Notificar quando um ticket for atribuído a você
                          </p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Status alterado</Label>
                          <p className="text-sm text-muted-foreground">
                            Notificar sobre mudanças de status
                          </p>
                        </div>
                        <Switch />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Tickets urgentes</Label>
                          <p className="text-sm text-muted-foreground">
                            Notificar sobre tickets marcados como urgentes
                          </p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Configurações de Email</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="smtp-host">Servidor SMTP</Label>
                        <Input id="smtp-host" placeholder="smtp.gmail.com" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="smtp-port">Porta SMTP</Label>
                        <Input id="smtp-port" type="number" placeholder="587" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="smtp-user">Usuário SMTP</Label>
                        <Input id="smtp-user" type="email" placeholder="seu@email.com" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="smtp-pass">Senha SMTP</Label>
                        <Input id="smtp-pass" type="password" placeholder="********" />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Segurança */}
              <TabsContent value="security">
                <Card>
                  <CardHeader><CardTitle>Seguranca da conta</CardTitle></CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <p>Novas senhas exigem de 12 a 128 caracteres.</p>
                    <p>As sessoes usam tokens com validade limitada e renovacao protegida.</p>
                    <p>Autenticacao de dois fatores ainda nao esta disponivel.</p>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Integrações */}
              <TabsContent value="integrations">
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Integrações Disponíveis</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <Mail className="h-6 w-6 text-blue-500" />
                          <div>
                            <p className="font-medium">Email</p>
                            <p className="text-sm text-muted-foreground">Integração com SMTP</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">Configurar</Button>
                      </div>
                      
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <Database className="h-6 w-6 text-green-500" />
                          <div>
                            <p className="font-medium">Armazenamento local</p>
                            <p className="text-sm text-muted-foreground">PostgreSQL e anexos na VPS; autenticação</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">Conectar</Button>
                      </div>
                      
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <Users className="h-6 w-6 text-purple-500" />
                          <div>
                            <p className="font-medium">Slack</p>
                            <p className="text-sm text-muted-foreground">Notificações em equipe</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">Instalar</Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Webhooks</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="webhook-url">URL do Webhook</Label>
                        <Input id="webhook-url" placeholder="https://api.exemplo.com/webhook" />
                      </div>
                      <div className="space-y-2">
                        <Label>Eventos para notificar</Label>
                        <div className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <Switch id="webhook-create" />
                            <Label htmlFor="webhook-create">Ticket criado</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Switch id="webhook-update" />
                            <Label htmlFor="webhook-update">Ticket atualizado</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Switch id="webhook-close" />
                            <Label htmlFor="webhook-close">Ticket fechado</Label>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Aparência */}
              <TabsContent value="appearance">
                <Card>
                  <CardHeader>
                    <CardTitle>Personalização da Interface</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="logo-upload">Logo da Empresa</Label>
                      <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
                        <p className="text-sm text-muted-foreground mb-2">
                          Clique para fazer upload do logo (PNG, JPG - máx. 2MB)
                        </p>
                        <Button variant="outline" size="sm">
                          Selecionar Arquivo
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="primary-color">Cor Primária</Label>
                      <div className="flex gap-2">
                        <Input id="primary-color" defaultValue="#2563eb" className="w-20" />
                        <div className="w-10 h-10 bg-primary rounded border"></div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="welcome-message">Mensagem de Boas-vindas</Label>
                      <Textarea 
                        id="welcome-message" 
                        defaultValue="Bem-vindo ao sistema de tickets! Nossa equipe está pronta para ajudar você."
                        className="min-h-20"
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Workflow */}
              <TabsContent value="workflow">
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Regras de Atribuição</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="auto-assign">Atribuição Automática</Label>
                        <Select defaultValue="round-robin">
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="manual">Manual</SelectItem>
                            <SelectItem value="round-robin">Round Robin</SelectItem>
                            <SelectItem value="random">Aleatória</SelectItem>
                            <SelectItem value="workload">Menor carga</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Atribuir tickets urgentes imediatamente</Label>
                          <p className="text-sm text-muted-foreground">
                            Notificar atendentes sobre tickets urgentes
                          </p>
                        </div>
                        <Switch defaultChecked />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>SLA e Prazos</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="response-time">Tempo de resposta inicial (horas)</Label>
                        <Input id="response-time" type="number" defaultValue="2" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="resolution-time">Tempo para resolução (horas)</Label>
                        <Input id="resolution-time" type="number" defaultValue="24" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="urgent-response">Resposta para tickets urgentes (horas)</Label>
                        <Input id="urgent-response" type="number" defaultValue="1" />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>

            {/* Action Buttons */}
            <div className="flex justify-end gap-4 pt-6 border-t">
              <Button disabled variant="outline" className="gap-2">
                <RotateCcw className="h-4 w-4" />
                Resetar
              </Button>
              <Button disabled className="gap-2">
                <Save className="h-4 w-4" />
                Salvar Configurações
              </Button>
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}