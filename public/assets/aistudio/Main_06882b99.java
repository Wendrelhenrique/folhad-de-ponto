import javax.swing.*;
import javax.swing.border.*;
import javax.swing.event.*;
import javax.swing.plaf.FontUIResource;
import javax.swing.table.*;
import java.awt.*;
import java.awt.event.*;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.text.*;
import java.util.*;
import java.util.List;

public class Main {

    // ===================== PALETA: preto, amarelo, cinza e branco =====================
    static final Color BRANCO         = Color.WHITE;
    static final Color PRETO          = new Color(13, 13, 13);
    static final Color CINZA_50       = new Color(246, 246, 244);
    static final Color CINZA_100      = new Color(232, 232, 228);
    static final Color CINZA_300      = new Color(201, 201, 195);
    static final Color CINZA_500      = new Color(111, 111, 105);
    static final Color CINZA_800      = new Color(38, 38, 38);
    static final Color AMARELO        = new Color(255, 196, 0);
    static final Color AMARELO_ESCURO = new Color(224, 168, 0);
    static final Color AMARELO_CLARO  = new Color(255, 244, 204);
    static final Color AMBAR          = new Color(122, 86, 0);   // legível sobre fundo branco
    static final Color VERMELHO       = new Color(198, 40, 40);
    static final Color VERMELHO_CLARO = new Color(251, 230, 230);

    static final Locale PT_BR = Locale.forLanguageTag("pt-BR");
    static final NumberFormat MOEDA = NumberFormat.getCurrencyInstance(PT_BR);
    static final DecimalFormat PERCENTUAL = new DecimalFormat("0.##", DecimalFormatSymbols.getInstance(PT_BR));

    static String moeda(double valor) {
        return MOEDA.format(valor).replace('\u00A0', ' ');
    }

    static String matriculaFormatada(float matricula) {
        return String.format(Locale.ROOT, "%.0f", matricula);
    }

    // ===================== CLASSES =====================
    public static class Funcionario {
        String nome;
        float matricula;
        double salario = 2000.00;
        int faltas;

        public Funcionario(String nome, float matricula, int faltas) {
            this.nome = nome;
            this.matricula = matricula;
            this.faltas = faltas;
        }

        public static double calcularSalarioFinal(double salario, int faltas) {
            double salariofinal;
            salariofinal = salario - (salario / 30) * faltas;
            return salariofinal;
        }

        String tipo()        { return "comum"; }
        String beneficio()   { return "Não possui"; }
        double extra()       { return 0; }
        double salarioFinal() { return calcularSalarioFinal(salario, faltas); }
    }

    public static class FuncionarioComissao extends Funcionario {
        float valorVendas;
        double percentual;

        public FuncionarioComissao(String nome, float matricula, int faltas, float valorVendas, double percentual) {
            super(nome, matricula, faltas);
            this.valorVendas = valorVendas;
            this.percentual = percentual;
        }

        public static double calcularComissao(float valorVendas, double percentual) {
            double extraPercentual;
            extraPercentual = valorVendas * (percentual / 100);
            return extraPercentual;
        }

        public static double calcularSalarioComisionado(double extraPercentual, int faltas) {
            double salario = 2000.00;
            double salariofinal = calcularSalarioFinal(salario, faltas);
            salariofinal += extraPercentual;
            return salariofinal;
        }

        @Override String tipo()      { return "comissao"; }
        @Override String beneficio() { return "Comissão"; }
        @Override double extra()     { return calcularComissao(valorVendas, percentual); }
        @Override double salarioFinal() { return calcularSalarioComisionado(extra(), faltas); }
    }

    public static class FuncionarioProducao extends Funcionario {
        int quantidadeDePecas;
        double valorPorPecas;

        public FuncionarioProducao(String nome, float matricula, int faltas, int quantidadeDePecas, double valorPorPecas) {
            super(nome, matricula, faltas);
            this.quantidadeDePecas = quantidadeDePecas;
            this.valorPorPecas = valorPorPecas;
        }

        public static double calcularProdutividade(double valorPorPecas, int quantidadeDePecas) {
            double extraProdutividade;
            extraProdutividade = valorPorPecas * quantidadeDePecas;
            return extraProdutividade;
        }

        public static double calcularSalarioProducao(double extraProdutividade, double salario, int faltas) {
            double salariofinal = calcularSalarioFinal(salario, faltas);
            salariofinal += extraProdutividade;
            return salariofinal;
        }

        @Override String tipo()      { return "producao"; }
        @Override String beneficio() { return "Produtividade"; }
        @Override double extra()     { return calcularProdutividade(valorPorPecas, quantidadeDePecas); }
        @Override double salarioFinal() { return calcularSalarioProducao(extra(), salario, faltas); }
    }

    // ===================== ARMAZENAMENTO =====================
    static class Banco {
        static final Path ARQUIVO = Paths.get("funcionarios.csv");

        static List<Funcionario> carregar() {
            List<Funcionario> lista = new ArrayList<>();
            if (!Files.exists(ARQUIVO)) return lista;
            try {
                for (String linha : Files.readAllLines(ARQUIVO, StandardCharsets.UTF_8)) {
                    if (linha.isBlank()) continue;
                    try {
                        String[] p = linha.split(";", -1);
                        String nome = p[1];
                        float matricula = Float.parseFloat(p[2]);
                        int faltas = Integer.parseInt(p[3]);
                        switch (p[0]) {
                            case "comissao":
                                lista.add(new FuncionarioComissao(nome, matricula, faltas,
                                        Float.parseFloat(p[4]), Double.parseDouble(p[5])));
                                break;
                            case "producao":
                                lista.add(new FuncionarioProducao(nome, matricula, faltas,
                                        Integer.parseInt(p[4]), Double.parseDouble(p[5])));
                                break;
                            default:
                                lista.add(new Funcionario(nome, matricula, faltas));
                        }
                    } catch (RuntimeException e) {
                        
                    }
                }
            } catch (IOException e) {
            
            }
            return lista;
        }

        static void salvar(List<Funcionario> lista) throws IOException {
            List<String> linhas = new ArrayList<>();
            for (Funcionario f : lista) {
                String linha = f.tipo() + ";" + f.nome.replace(';', ',') + ";"
                        + matriculaFormatada(f.matricula) + ";" + f.faltas;
                if (f instanceof FuncionarioComissao) {
                    FuncionarioComissao c = (FuncionarioComissao) f;
                    linha += ";" + c.valorVendas + ";" + c.percentual;
                } else if (f instanceof FuncionarioProducao) {
                    FuncionarioProducao p = (FuncionarioProducao) f;
                    linha += ";" + p.quantidadeDePecas + ";" + p.valorPorPecas;
                }
                linhas.add(linha);
            }
            Files.write(ARQUIVO, linhas, StandardCharsets.UTF_8);
        }
    }

    // ===================== COMPONENTES VISUAIS =====================
    static Graphics2D suave(Graphics g) {
        Graphics2D g2 = (Graphics2D) g.create();
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        return g2;
    }

    static void desenharTexto(Graphics2D g2, Component c, String texto, Color cor, Font fonte) {
        g2.setFont(fonte);
        g2.setColor(cor);
        FontMetrics fm = g2.getFontMetrics();
        int x = (c.getWidth() - fm.stringWidth(texto)) / 2;
        int y = (c.getHeight() - fm.getHeight()) / 2 + fm.getAscent();
        g2.drawString(texto, x, y);
    }

    /** Botão de ação (amarelo, cinza ou vermelho). */
    static class Botao extends JButton {
        enum Estilo { AMARELO, CINZA, VERMELHO }
        private final Estilo estilo;
        private boolean sobre;

        Botao(String texto, Estilo estilo) {
            super(texto);
            this.estilo = estilo;
            setContentAreaFilled(false);
            setFocusPainted(false);
            setBorderPainted(false);
            setOpaque(false);
            setBorder(new EmptyBorder(9, 18, 9, 18));
            setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
            setFont(getFont().deriveFont(Font.BOLD));
            addMouseListener(new MouseAdapter() {
                @Override public void mouseEntered(MouseEvent e) { sobre = true; repaint(); }
                @Override public void mouseExited(MouseEvent e)  { sobre = false; repaint(); }
            });
        }

        @Override protected void paintComponent(Graphics g) {
            Graphics2D g2 = suave(g);
            Color fundo, texto, borda = null;
            switch (estilo) {
                case AMARELO:
                    fundo = sobre ? PRETO : AMARELO; texto = sobre ? AMARELO : PRETO; borda = PRETO; break;
                case VERMELHO:
                    fundo = sobre ? VERMELHO_CLARO : BRANCO; texto = VERMELHO; borda = VERMELHO; break;
                default:
                    fundo = sobre ? CINZA_50 : BRANCO; texto = CINZA_800; borda = CINZA_300; break;
            }
            g2.setColor(fundo);
            g2.fillRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 6, 6);
            if (borda != null) {
                g2.setColor(borda);
                g2.drawRoundRect(0, 0, getWidth() - 1, getHeight() - 1, 6, 6);
            }
            desenharTexto(g2, this, getText(), texto, getFont());
            g2.dispose();
        }
    }

    static class Seletor extends JToggleButton {
        Seletor(String texto) {
            super(texto);
            setContentAreaFilled(false);
            setFocusPainted(false);
            setBorderPainted(false);
            setOpaque(false);
            setBorder(new EmptyBorder(10, 6, 10, 6));
            setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        }

        @Override protected void paintComponent(Graphics g) {
            Graphics2D g2 = suave(g);
            boolean ativo = isSelected();
            g2.setColor(ativo ? PRETO : (getModel().isRollover() ? AMARELO_CLARO : BRANCO));
            g2.fillRect(0, 0, getWidth(), getHeight());
            g2.setColor(CINZA_300);
            g2.drawLine(getWidth() - 1, 0, getWidth() - 1, getHeight());
            desenharTexto(g2, this, getText(), ativo ? AMARELO : CINZA_800,
                    getFont().deriveFont(ativo ? Font.BOLD : Font.PLAIN));
            g2.dispose();
        }
    }

    static class AbaBotao extends JToggleButton {
        AbaBotao(String texto) {
            super(texto);
            setContentAreaFilled(false);
            setFocusPainted(false);
            setBorderPainted(false);
            setOpaque(false);
            setBorder(new EmptyBorder(10, 14, 12, 14));
            setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        }

        @Override protected void paintComponent(Graphics g) {
            Graphics2D g2 = suave(g);
            boolean ativo = isSelected();
            desenharTexto(g2, this, getText(), ativo ? PRETO : CINZA_500,
                    getFont().deriveFont(ativo ? Font.BOLD : Font.PLAIN));
            if (ativo) {
                g2.setColor(AMARELO);
                g2.fillRect(0, getHeight() - 4, getWidth(), 4);
            }
            g2.dispose();
        }
    }

    /** Barra de rolagem fina, em cinza, no lugar do azul padrão do Swing. */
    static class BarraUI extends javax.swing.plaf.basic.BasicScrollBarUI {
        private static JButton semBotao() {
            JButton b = new JButton();
            b.setPreferredSize(new Dimension(0, 0));
            b.setMinimumSize(new Dimension(0, 0));
            b.setMaximumSize(new Dimension(0, 0));
            return b;
        }
        @Override protected JButton createDecreaseButton(int orientation) { return semBotao(); }
        @Override protected JButton createIncreaseButton(int orientation) { return semBotao(); }
        @Override protected void paintTrack(Graphics g, JComponent c, Rectangle r) {
            g.setColor(CINZA_50);
            g.fillRect(r.x, r.y, r.width, r.height);
        }
        @Override protected void paintThumb(Graphics g, JComponent c, Rectangle r) {
            if (r.isEmpty() || !scrollbar.isEnabled()) return;
            Graphics2D g2 = suave(g);
            g2.setColor(isDragging || isThumbRollover() ? PRETO : CINZA_300);
            g2.fillRoundRect(r.x + 2, r.y + 2, r.width - 4, r.height - 4, 8, 8);
            g2.dispose();
        }
    }

    static void estilizarRolagem(JScrollPane rolagem) {
        rolagem.getVerticalScrollBar().setUI(new BarraUI());
        rolagem.getHorizontalScrollBar().setUI(new BarraUI());
        rolagem.getVerticalScrollBar().setPreferredSize(new Dimension(12, 0));
        rolagem.getHorizontalScrollBar().setPreferredSize(new Dimension(0, 12));
    }

    static class Erro extends Exception {
        Erro(String mensagem) { super(mensagem); }
    }

    // ===================== JANELA PRINCIPAL =====================
    static class Janela extends JFrame {
        private static final Map<String, String> NOMES = new LinkedHashMap<>();
        private static final Map<String, String> TITULOS = new LinkedHashMap<>();
        static {
            NOMES.put("comum", "Comum");
            NOMES.put("comissao", "Comissão");
            NOMES.put("producao", "Produção");
            TITULOS.put("comum", "Funcionário comum");
            TITULOS.put("comissao", "Funcionário com comissão");
            TITULOS.put("producao", "Funcionário de produção");
        }

        private final List<Funcionario> funcionarios = Banco.carregar();
        private String tipoAtual = "comum";
        private Float selecionada = null;
        private boolean atualizandoTabela = false;

        // formulário
        private final JTextField campoNome = new JTextField();
        private final JTextField campoMatricula = new JTextField();
        private final JTextField campoFaltas = new JTextField("0");
        private final JTextField campoVendas = new JTextField();
        private final JTextField campoPercentual = new JTextField();
        private final JTextField campoPecas = new JTextField();
        private final JTextField campoValorPeca = new JTextField();
        private final JLabel rotuloErro = new JLabel();
        private final CardLayout cartasExtras = new CardLayout();
        private final JPanel painelExtras = new JPanel(cartasExtras);

        private final JPanel holeriteBox = new JPanel(new BorderLayout());
        private final CardLayout cartasAbas = new CardLayout();
        private final JPanel painelAbas = new JPanel(cartasAbas);
        private final DefaultTableModel modelo = new DefaultTableModel(
                new String[]{"Tipo", "Nome", "Matrícula", "Faltas", "Salário final"}, 0) {
            @Override public boolean isCellEditable(int r, int c) { return false; }
        };
        private final JTable tabela = new JTable(modelo);
        private final JLabel rotuloTotal = new JLabel();
        private final JPanel pontoBox = new JPanel();
        private final JLabel valorTotal = new JLabel("0");
        private final JLabel valorBudget = new JLabel(moeda(0));
        private final JLabel valorMedia = new JLabel(moeda(0));

        Janela() {
            super("FolhaPro — Sistema de Funcionários");
            setDefaultCloseOperation(EXIT_ON_CLOSE);
            getContentPane().setBackground(CINZA_50);
            setLayout(new BorderLayout());

            add(montarCabecalho(), BorderLayout.NORTH);

            JPanel corpo = new JPanel(new BorderLayout(24, 0));
            corpo.setBackground(CINZA_50);
            corpo.setBorder(new EmptyBorder(24, 24, 24, 24));
            corpo.add(montarCadastro(), BorderLayout.WEST);
            corpo.add(montarDireita(), BorderLayout.CENTER);
            add(corpo, BorderLayout.CENTER);

            definirTipo("comum");
            atualizar();

            setSize(1200, 820);
            setMinimumSize(new Dimension(1000, 700));
            setLocationRelativeTo(null);
        }

        private JPanel montarCabecalho() {
            JPanel topo = new JPanel(new BorderLayout(24, 0));
            topo.setBackground(PRETO);
            topo.setBorder(new CompoundBorder(new MatteBorder(0, 0, 5, 0, AMARELO), new EmptyBorder(16, 24, 16, 24)));

            // marca: logo sobre placa branca com moldura amarela
            JPanel placa = new JPanel(new BorderLayout());
            placa.setBackground(BRANCO);
            placa.setBorder(new CompoundBorder(new LineBorder(AMARELO, 3), new EmptyBorder(8, 16, 8, 16)));
            Image logo = carregarLogo();
            if (logo != null) {
                int altura = 100;
                int largura = Math.round(logo.getWidth(null) * (altura / (float) logo.getHeight(null)));
                placa.add(new JLabel(new ImageIcon(logo.getScaledInstance(largura, altura, Image.SCALE_SMOOTH))), BorderLayout.CENTER);
                setIconImage(logo);
            } else {
                JLabel nomeMarca = new JLabel("FolhaPro");
                nomeMarca.setForeground(PRETO);
                nomeMarca.setFont(nomeMarca.getFont().deriveFont(Font.BOLD, 26f));
                placa.add(nomeMarca, BorderLayout.CENTER);
            }

            JLabel selo = new JLabel("FOLHAPRO");
            selo.setForeground(AMARELO);
            selo.setFont(selo.getFont().deriveFont(Font.BOLD, 12f));
            JLabel titulo = new JLabel("Sistema de Funcionários");
            titulo.setForeground(BRANCO);
            titulo.setFont(titulo.getFont().deriveFont(Font.BOLD, 26f));
            JLabel sub = new JLabel("Cadastro, folha de ponto e resumo da folha");
            sub.setForeground(CINZA_300);
            sub.setFont(sub.getFont().deriveFont(Font.PLAIN, 14f));
            JPanel textos = new JPanel();
            textos.setLayout(new BoxLayout(textos, BoxLayout.Y_AXIS));
            textos.setOpaque(false);
            textos.setBorder(new CompoundBorder(new MatteBorder(0, 4, 0, 0, AMARELO), new EmptyBorder(2, 20, 2, 0)));
            textos.add(selo);
            textos.add(Box.createVerticalStrut(2));
            textos.add(titulo);
            textos.add(Box.createVerticalStrut(4));
            textos.add(sub);

            JPanel centro = new JPanel(new GridBagLayout());   // centraliza o bloco de texto na vertical
            centro.setOpaque(false);
            GridBagConstraints gc = new GridBagConstraints();
            gc.anchor = GridBagConstraints.WEST;
            gc.weightx = 1;
            centro.add(textos, gc);
            topo.add(placa, BorderLayout.WEST);
            topo.add(centro, BorderLayout.CENTER);
            return topo;
        }

        /** Procura logo.png na pasta do programa, no classpath e na pasta atual. */
        private Image carregarLogo() {
            try {
                java.net.URL url = Main.class.getResource("/logo.png");
                if (url != null) return javax.imageio.ImageIO.read(url);
                for (Path p : new Path[]{Paths.get("logo.png"), Paths.get("projeto", "logo.png")}) {
                    if (Files.exists(p)) return javax.imageio.ImageIO.read(p.toFile());
                }
            } catch (Exception e) {
                // sem logo: o cabeçalho usa o nome em texto
            }
            return null;
        }

        private JPanel campo(String rotulo, JTextField campo) {
            estilizar(campo);
            JLabel l = new JLabel(rotulo);
            l.setForeground(CINZA_500);
            l.setFont(l.getFont().deriveFont(Font.PLAIN, 12.5f));
            JPanel p = new JPanel(new BorderLayout(0, 4));
            p.setOpaque(false);
            p.add(l, BorderLayout.NORTH);
            p.add(campo, BorderLayout.CENTER);
            return p;
        }

        private void estilizar(JTextField c) {
            Border normal = new CompoundBorder(new LineBorder(CINZA_300, 1, true), new EmptyBorder(7, 9, 7, 9));
            Border foco = new CompoundBorder(new LineBorder(PRETO, 2, true), new EmptyBorder(6, 8, 6, 8));
            c.setBorder(normal);
            c.setForeground(CINZA_800);
            c.setCaretColor(PRETO);
            c.setSelectionColor(AMARELO);
            c.setSelectedTextColor(CINZA_800);
            c.addFocusListener(new FocusAdapter() {
                @Override public void focusGained(FocusEvent e) { c.setBorder(foco); }
                @Override public void focusLost(FocusEvent e)   { c.setBorder(normal); }
            });
        }

        private JPanel montarCadastro() {
            JPanel p = new JPanel();
            p.setLayout(new BoxLayout(p, BoxLayout.Y_AXIS));
            p.setBackground(BRANCO);
            p.setBorder(new CompoundBorder(new CompoundBorder(new MatteBorder(4, 0, 0, 0, PRETO), new LineBorder(CINZA_100)), new EmptyBorder(18, 20, 20, 20)));
            p.setPreferredSize(new Dimension(360, 100));

            JLabel titulo = new JLabel("NOVO FUNCIONÁRIO");
            titulo.setFont(titulo.getFont().deriveFont(Font.BOLD, 14f));
            titulo.setForeground(PRETO);
            titulo.setAlignmentX(Component.LEFT_ALIGNMENT);
            p.add(titulo);
            p.add(Box.createVerticalStrut(14));

            JPanel seletores = new JPanel(new GridLayout(1, 3));
            seletores.setBorder(new LineBorder(PRETO));
            ButtonGroup grupo = new ButtonGroup();
            for (String tipo : NOMES.keySet()) {
                Seletor s = new Seletor(NOMES.get(tipo));
                s.addActionListener(e -> definirTipo(tipo));
                s.setName(tipo);
                grupo.add(s);
                seletores.add(s);
                if (tipo.equals("comum")) s.setSelected(true);
            }
            seletores.setMaximumSize(new Dimension(Integer.MAX_VALUE, 40));
            seletores.setAlignmentX(Component.LEFT_ALIGNMENT);
            p.add(seletores);
            p.add(Box.createVerticalStrut(16));

            // erro
            rotuloErro.setOpaque(true);
            rotuloErro.setBackground(VERMELHO_CLARO);
            rotuloErro.setForeground(VERMELHO);
            rotuloErro.setBorder(new CompoundBorder(new MatteBorder(0, 4, 0, 0, VERMELHO), new EmptyBorder(9, 10, 9, 10)));
            rotuloErro.setVisible(false);
            rotuloErro.setAlignmentX(Component.LEFT_ALIGNMENT);
            p.add(rotuloErro);

            JPanel pNome = campo("Nome", campoNome);
            fixar(pNome);
            p.add(pNome);
            p.add(Box.createVerticalStrut(12));

            JPanel linha = new JPanel(new GridLayout(1, 2, 12, 0));
            linha.setOpaque(false);
            linha.add(campo("Matrícula", campoMatricula));
            linha.add(campo("Faltas (0 a 30)", campoFaltas));
            fixar(linha);
            p.add(linha);
            p.add(Box.createVerticalStrut(12));

            painelExtras.setOpaque(false);
            painelExtras.add(new JPanel() {{ setOpaque(false); }}, "comum");

            JPanel comissao = new JPanel(new GridLayout(1, 2, 12, 0));
            comissao.setOpaque(false);
            comissao.add(campo("Valor das vendas (R$)", campoVendas));
            comissao.add(campo("Comissão (%)", campoPercentual));
            painelExtras.add(wrapTopo(comissao), "comissao");

            JPanel producao = new JPanel(new GridLayout(1, 2, 12, 0));
            producao.setOpaque(false);
            producao.add(campo("Peças produzidas", campoPecas));
            producao.add(campo("Valor por peça (R$)", campoValorPeca));
            painelExtras.add(wrapTopo(producao), "producao");

            painelExtras.setPreferredSize(new Dimension(10, 62));
            painelExtras.setMaximumSize(new Dimension(Integer.MAX_VALUE, 62));
            painelExtras.setAlignmentX(Component.LEFT_ALIGNMENT);
            p.add(painelExtras);
            p.add(Box.createVerticalStrut(8));

            Botao salvar = new Botao("Calcular e salvar", Botao.Estilo.AMARELO);
            salvar.addActionListener(e -> salvar());
            Botao limpar = new Botao("Limpar", Botao.Estilo.CINZA);
            limpar.addActionListener(e -> { limparFormulario(); mostrarErro(""); });
            JPanel acoes = new JPanel(new BorderLayout(10, 0));
            acoes.setOpaque(false);
            acoes.add(salvar, BorderLayout.CENTER);
            acoes.add(limpar, BorderLayout.EAST);
            fixar(acoes);
            p.add(acoes);
            p.add(Box.createVerticalGlue());

            getRootPane().setDefaultButton(salvar);
            return p;
        }

        private JPanel wrapTopo(JPanel conteudo) {
            JPanel w = new JPanel(new BorderLayout());
            w.setOpaque(false);
            w.add(conteudo, BorderLayout.NORTH);
            return w;
        }

        private void fixar(JComponent c) {
            c.setAlignmentX(Component.LEFT_ALIGNMENT);
            c.setMaximumSize(new Dimension(Integer.MAX_VALUE, c.getPreferredSize().height));
        }

        private JPanel montarDireita() {
            JPanel direita = new JPanel(new BorderLayout(0, 16));
            direita.setOpaque(false);

            holeriteBox.setOpaque(false);
            holeriteBox.setPreferredSize(new Dimension(10, 300));
            direita.add(holeriteBox, BorderLayout.NORTH);

            JPanel card = new JPanel(new BorderLayout());
            card.setBackground(BRANCO);
            card.setBorder(new CompoundBorder(new CompoundBorder(new MatteBorder(4, 0, 0, 0, PRETO), new LineBorder(CINZA_100)), new EmptyBorder(8, 20, 16, 20)));

            JPanel barra = new JPanel(new FlowLayout(FlowLayout.LEFT, 4, 0));
            barra.setOpaque(false);
            barra.setBorder(new MatteBorder(0, 0, 2, 0, CINZA_100));
            ButtonGroup grupo = new ButtonGroup();
            String[][] abas = {{"lista", "Funcionários"}, {"ponto", "Folha de ponto"}, {"resumo", "Resumo da folha"}};
            for (String[] a : abas) {
                AbaBotao b = new AbaBotao(a[1]);
                b.addActionListener(e -> cartasAbas.show(painelAbas, a[0]));
                grupo.add(b);
                barra.add(b);
                if (a[0].equals("lista")) b.setSelected(true);
            }

            painelAbas.setOpaque(false);
            painelAbas.setBorder(new EmptyBorder(14, 0, 0, 0));
            painelAbas.add(montarAbaLista(), "lista");
            painelAbas.add(montarAbaPonto(), "ponto");
            painelAbas.add(montarAbaResumo(), "resumo");

            card.add(barra, BorderLayout.NORTH);
            card.add(painelAbas, BorderLayout.CENTER);
            direita.add(card, BorderLayout.CENTER);
            return direita;
        }

        private JPanel montarAbaLista() {
            JPanel p = new JPanel(new BorderLayout(0, 10));
            p.setOpaque(false);

            Botao remover = new Botao("Remover selecionado", Botao.Estilo.VERMELHO);
            remover.addActionListener(e -> removerSelecionado());
            Botao apagar = new Botao("Apagar todos", Botao.Estilo.VERMELHO);
            apagar.addActionListener(e -> apagarTodos());
            JPanel barra = new JPanel(new FlowLayout(FlowLayout.RIGHT, 8, 0));
            barra.setOpaque(false);
            barra.add(remover);
            barra.add(apagar);
            p.add(barra, BorderLayout.NORTH);

            tabela.setRowHeight(32);
            tabela.setShowVerticalLines(false);
            tabela.setShowHorizontalLines(true);
            tabela.setGridColor(CINZA_100);
            tabela.setIntercellSpacing(new Dimension(0, 1));
            tabela.setSelectionBackground(AMARELO_CLARO);
            tabela.setSelectionForeground(CINZA_800);
            tabela.setForeground(CINZA_800);
            tabela.setBackground(BRANCO);
            tabela.setFillsViewportHeight(true);
            tabela.setSelectionMode(ListSelectionModel.SINGLE_SELECTION);
            tabela.getTableHeader().setReorderingAllowed(false);

            DefaultTableCellRenderer celula = new DefaultTableCellRenderer() {
                @Override public Component getTableCellRendererComponent(JTable t, Object v, boolean sel, boolean foco, int r, int c) {
                    super.getTableCellRendererComponent(t, v, sel, false, r, c);
                    setBorder(new EmptyBorder(0, 10, 0, 10));
                    setHorizontalAlignment(c >= 2 ? SwingConstants.RIGHT : SwingConstants.LEFT);
                    return this;
                }
            };
            DefaultTableCellRenderer cabecalho = new DefaultTableCellRenderer() {
                @Override public Component getTableCellRendererComponent(JTable t, Object v, boolean sel, boolean foco, int r, int c) {
                    super.getTableCellRendererComponent(t, v, false, false, r, c);
                    setBackground(PRETO);
                    setForeground(AMARELO);
                    setFont(getFont().deriveFont(Font.BOLD, 12f));
                    setText(v == null ? "" : v.toString().toUpperCase());
                    setBorder(new EmptyBorder(9, 10, 9, 10));
                    setHorizontalAlignment(c >= 2 ? SwingConstants.RIGHT : SwingConstants.LEFT);
                    return this;
                }
            };
            for (int i = 0; i < tabela.getColumnCount(); i++) {
                tabela.getColumnModel().getColumn(i).setCellRenderer(celula);
                tabela.getColumnModel().getColumn(i).setHeaderRenderer(cabecalho);
            }
            tabela.getSelectionModel().addListSelectionListener((ListSelectionEvent e) -> {
                if (e.getValueIsAdjusting() || atualizandoTabela) return;
                int linha = tabela.getSelectedRow();
                if (linha >= 0 && linha < funcionarios.size()) {
                    selecionada = funcionarios.get(linha).matricula;
                    atualizarHolerite();
                }
            });

            JScrollPane rolagem = new JScrollPane(tabela);
            rolagem.setBorder(new LineBorder(CINZA_100));
            estilizarRolagem(rolagem);
            rolagem.getViewport().setBackground(BRANCO);
            p.add(rolagem, BorderLayout.CENTER);

            rotuloTotal.setForeground(PRETO);
            rotuloTotal.setFont(rotuloTotal.getFont().deriveFont(Font.BOLD));
            p.add(rotuloTotal, BorderLayout.SOUTH);
            return p;
        }

        private JScrollPane montarAbaPonto() {
            pontoBox.setOpaque(false);
            JPanel wrapper = new JPanel(new BorderLayout());
            wrapper.setOpaque(false);
            wrapper.add(pontoBox, BorderLayout.NORTH);
            JScrollPane rolagem = new JScrollPane(wrapper);
            rolagem.setBorder(null);
            rolagem.setOpaque(false);
            rolagem.getViewport().setOpaque(false);
            rolagem.getVerticalScrollBar().setUnitIncrement(16);
            estilizarRolagem(rolagem);
            return rolagem;
        }

        private JPanel montarAbaResumo() {
            JPanel linha = new JPanel(new GridLayout(1, 3, 16, 0));
            linha.setOpaque(false);
            linha.add(bloco("Colaboradores cadastrados", valorTotal, false));
            linha.add(bloco("Orçamento necessário para a folha", valorBudget, true));
            linha.add(bloco("Salário médio por funcionário", valorMedia, false));
            JPanel p = new JPanel(new BorderLayout());
            p.setOpaque(false);
            p.add(linha, BorderLayout.NORTH);
            return p;
        }

        private JPanel bloco(String rotulo, JLabel valor, boolean destaque) {
            JPanel p = new JPanel(new BorderLayout(0, 6));
            p.setBackground(destaque ? PRETO : CINZA_50);
            p.setBorder(new CompoundBorder(new CompoundBorder(new MatteBorder(4, 0, 0, 0, destaque ? AMARELO : PRETO),
                    new LineBorder(destaque ? PRETO : CINZA_300)), new EmptyBorder(14, 16, 16, 16)));
            JLabel l = new JLabel(rotulo);
            l.setForeground(destaque ? CINZA_300 : CINZA_500);
            valor.setForeground(destaque ? AMARELO : PRETO);
            valor.setFont(valor.getFont().deriveFont(Font.BOLD, 24f));
            p.add(l, BorderLayout.NORTH);
            p.add(valor, BorderLayout.CENTER);
            return p;
        }

        private void definirTipo(String tipo) {
            tipoAtual = tipo;
            cartasExtras.show(painelExtras, tipo);
            mostrarErro("");
        }

        private void mostrarErro(String mensagem) {
            rotuloErro.setText("<html><body style='width:250px'>" + mensagem + "</body></html>");
            rotuloErro.setVisible(!mensagem.isEmpty());
            rotuloErro.getParent().revalidate();
            rotuloErro.getParent().repaint();
        }

        private double numero(JTextField campo, String mensagem) throws Erro {
            String t = campo.getText().trim().replace(',', '.');
            if (t.isEmpty()) throw new Erro(mensagem);
            try {
                double v = Double.parseDouble(t);
                if (Double.isNaN(v) || Double.isInfinite(v)) throw new Erro(mensagem);
                return v;
            } catch (NumberFormatException e) {
                throw new Erro(mensagem);
            }
        }

        private Funcionario lerFormulario() throws Erro {
            String nome = campoNome.getText().trim();
            if (nome.isEmpty()) throw new Erro("Digite o nome do funcionário.");

            String msgMatricula = "A matrícula deve ser um número inteiro de até 7 dígitos.";
            double m = numero(campoMatricula, msgMatricula);
            if (m < 0 || m != Math.floor(m) || m > 9999999) throw new Erro(msgMatricula);
            float matricula = (float) m;
            for (Funcionario f : funcionarios) {
                if (Float.compare(f.matricula, matricula) == 0) throw new Erro("Essa matrícula já está cadastrada.");
            }

            String msgFaltas = "As faltas devem ser um número inteiro de 0 a 30.";
            double fl = numero(campoFaltas, msgFaltas);
            if (fl < 0 || fl > 30 || fl != Math.floor(fl)) throw new Erro(msgFaltas);
            int faltas = (int) fl;

            if (tipoAtual.equals("comissao")) {
                double vendas = numero(campoVendas, "Digite o valor das vendas.");
                double perc = numero(campoPercentual, "Digite o percentual de comissão.");
                if (vendas < 0) throw new Erro("O valor das vendas não pode ser negativo.");
                if (perc < 0) throw new Erro("O percentual de comissão não pode ser negativo.");
                return new FuncionarioComissao(nome, matricula, faltas, (float) vendas, perc);
            }
            if (tipoAtual.equals("producao")) {
                String msgPecas = "Digite a quantidade de peças produzidas (número inteiro).";
                double pecas = numero(campoPecas, msgPecas);
                if (pecas < 0 || pecas != Math.floor(pecas) || pecas > Integer.MAX_VALUE) throw new Erro(msgPecas);
                double valor = numero(campoValorPeca, "Digite o valor por peça.");
                if (valor < 0) throw new Erro("O valor por peça não pode ser negativo.");
                return new FuncionarioProducao(nome, matricula, faltas, (int) pecas, valor);
            }
            return new Funcionario(nome, matricula, faltas);
        }

        private void salvar() {
            try {
                Funcionario f = lerFormulario();
                funcionarios.add(f);
                persistir();
                selecionada = f.matricula;
                limparFormulario();
                mostrarErro("");
                atualizar();
            } catch (Erro e) {
                mostrarErro(e.getMessage());
            }
        }

        private void persistir() {
            try {
                Banco.salvar(funcionarios);
            } catch (IOException e) {
                mostrarErro("Não foi possível gravar o arquivo funcionarios.csv.");
            }
        }

        private void limparFormulario() {
            for (JTextField c : new JTextField[]{campoNome, campoMatricula, campoVendas, campoPercentual, campoPecas, campoValorPeca}) {
                c.setText("");
            }
            campoFaltas.setText("0");
            campoNome.requestFocusInWindow();
        }

        private void removerSelecionado() {
            int linha = tabela.getSelectedRow();
            if (linha < 0 || linha >= funcionarios.size()) {
                JOptionPane.showMessageDialog(this, "Selecione um funcionário na tabela.", "Remover", JOptionPane.INFORMATION_MESSAGE);
                return;
            }
            Funcionario f = funcionarios.remove(linha);
            if (selecionada != null && Float.compare(selecionada, f.matricula) == 0) selecionada = null;
            persistir();
            atualizar();
        }

        private void apagarTodos() {
            if (funcionarios.isEmpty()) return;
            int r = JOptionPane.showConfirmDialog(this,
                    "Apagar todos os funcionários salvos? Essa ação não pode ser desfeita.",
                    "Apagar todos", JOptionPane.YES_NO_OPTION, JOptionPane.WARNING_MESSAGE);
            if (r == JOptionPane.YES_OPTION) {
                funcionarios.clear();
                selecionada = null;
                persistir();
                atualizar();
            }
        }

        private Funcionario atual() {
            if (selecionada == null) return null;
            for (Funcionario f : funcionarios) {
                if (Float.compare(f.matricula, selecionada) == 0) return f;
            }
            return null;
        }

        private void atualizar() {
            atualizarTabela();
            atualizarHolerite();
            atualizarPonto();
            atualizarResumo();
        }

        private void atualizarTabela() {
            atualizandoTabela = true;
            modelo.setRowCount(0);
            double total = 0;
            int selecionar = -1;
            for (int i = 0; i < funcionarios.size(); i++) {
                Funcionario f = funcionarios.get(i);
                modelo.addRow(new Object[]{NOMES.get(f.tipo()), f.nome, matriculaFormatada(f.matricula), f.faltas, moeda(f.salarioFinal())});
                total += f.salarioFinal();
                if (selecionada != null && Float.compare(f.matricula, selecionada) == 0) selecionar = i;
            }
            if (selecionar >= 0) tabela.setRowSelectionInterval(selecionar, selecionar);
            else tabela.clearSelection();
            atualizandoTabela = false;

            rotuloTotal.setText(funcionarios.isEmpty()
                    ? "Nenhum funcionário salvo. Preencha o formulário e clique em “Calcular e salvar”."
                    : "Total da folha (" + funcionarios.size() + (funcionarios.size() == 1 ? " funcionário" : " funcionários") + "): " + moeda(total));
        }

        private void atualizarHolerite() {
            holeriteBox.removeAll();
            Funcionario f = atual();
            if (f == null) {
                JLabel msg = new JLabel("O cálculo do salário aparece aqui depois que você salvar um funcionário.", SwingConstants.CENTER);
                msg.setForeground(CINZA_500);
                JPanel vazio = new JPanel(new BorderLayout());
                vazio.setBackground(BRANCO);
                vazio.setBorder(new LineBorder(CINZA_300));
                vazio.add(msg, BorderLayout.CENTER);
                holeriteBox.add(vazio, BorderLayout.CENTER);
            } else {
                holeriteBox.add(montarHolerite(f), BorderLayout.NORTH);
            }
            holeriteBox.revalidate();
            holeriteBox.repaint();
        }

        private JPanel linha(String rotulo, String valor, Color corValor) {
            JPanel p = new JPanel(new BorderLayout(12, 0));
            p.setOpaque(false);
            p.setBorder(new CompoundBorder(new MatteBorder(0, 0, 1, 0, CINZA_100), new EmptyBorder(7, 0, 7, 0)));
            JLabel r = new JLabel(rotulo);
            r.setForeground(CINZA_500);
            JLabel v = new JLabel(valor);
            v.setForeground(corValor);
            v.setFont(v.getFont().deriveFont(Font.BOLD));
            p.add(r, BorderLayout.WEST);
            p.add(v, BorderLayout.EAST);
            return p;
        }

        private JPanel montarHolerite(Funcionario f) {
            JPanel p = new JPanel(new BorderLayout());
            p.setBackground(BRANCO);
            p.setBorder(new LineBorder(PRETO, 2));

            JPanel titulo = new JPanel(new BorderLayout());
            titulo.setBackground(PRETO);
            titulo.setBorder(new EmptyBorder(10, 16, 10, 16));
            JLabel t = new JLabel(TITULOS.get(f.tipo()));
            t.setForeground(AMARELO);
            t.setFont(t.getFont().deriveFont(Font.BOLD));
            JLabel m = new JLabel("Matrícula " + matriculaFormatada(f.matricula));
            m.setForeground(CINZA_300);
            titulo.add(t, BorderLayout.WEST);
            titulo.add(m, BorderLayout.EAST);

            double desconto = (f.salario / 30) * f.faltas;
            JPanel itens = new JPanel(new GridLayout(0, 1));
            itens.setOpaque(false);
            itens.setBorder(new EmptyBorder(4, 16, 4, 16));
            itens.add(linha("Nome", f.nome, CINZA_800));
            itens.add(linha("Salário base", moeda(f.salario), CINZA_800));
            itens.add(linha("Faltas (" + f.faltas + ")", "− " + moeda(desconto), VERMELHO));
            if (f instanceof FuncionarioComissao) {
                FuncionarioComissao c = (FuncionarioComissao) f;
                itens.add(linha("Vendas", moeda(c.valorVendas), CINZA_800));
                itens.add(linha("Comissão (" + PERCENTUAL.format(c.percentual) + "%)", "+ " + moeda(c.extra()), AMBAR));
            } else if (f instanceof FuncionarioProducao) {
                FuncionarioProducao pr = (FuncionarioProducao) f;
                itens.add(linha("Peças × valor", pr.quantidadeDePecas + " × " + moeda(pr.valorPorPecas), CINZA_800));
                itens.add(linha("Produtividade", "+ " + moeda(pr.extra()), AMBAR));
            }

            JPanel total = new JPanel(new BorderLayout());
            total.setBackground(PRETO);
            total.setBorder(new CompoundBorder(new MatteBorder(4, 0, 0, 0, AMARELO), new EmptyBorder(12, 16, 12, 16)));
            JLabel rotulo = new JLabel("SALÁRIO FINAL");
            rotulo.setForeground(CINZA_300);
            JLabel valor = new JLabel(moeda(f.salarioFinal()));
            valor.setForeground(AMARELO);
            valor.setFont(valor.getFont().deriveFont(Font.BOLD, 26f));
            total.add(rotulo, BorderLayout.WEST);
            total.add(valor, BorderLayout.EAST);

            p.add(titulo, BorderLayout.NORTH);
            p.add(itens, BorderLayout.CENTER);
            p.add(total, BorderLayout.SOUTH);
            return p;
        }

        private void atualizarPonto() {
            pontoBox.removeAll();
            if (funcionarios.isEmpty()) {
                pontoBox.setLayout(new GridLayout(0, 1));
                JLabel msg = new JLabel("Nenhum colaborador cadastrado.");
                msg.setForeground(CINZA_500);
                pontoBox.add(msg);
            } else {
                pontoBox.setLayout(new GridLayout(0, 2, 16, 16));
                for (Funcionario f : funcionarios) pontoBox.add(montarFicha(f));
                if (funcionarios.size() % 2 == 1) {
                    JPanel vazio = new JPanel();
                    vazio.setOpaque(false);
                    pontoBox.add(vazio);
                }
            }
            pontoBox.revalidate();
            pontoBox.repaint();
        }

        private JPanel montarFicha(Funcionario f) {
            JPanel p = new JPanel(new BorderLayout());
            p.setBackground(BRANCO);
            p.setBorder(new LineBorder(CINZA_300));

            JPanel cab = new JPanel(new BorderLayout(8, 0));
            cab.setBackground(PRETO);
            cab.setBorder(new CompoundBorder(new MatteBorder(0, 0, 3, 0, AMARELO), new EmptyBorder(9, 14, 8, 14)));
            JLabel nome = new JLabel(f.nome);
            nome.setForeground(BRANCO);
            nome.setFont(nome.getFont().deriveFont(Font.BOLD));
            JLabel mat = new JLabel("Mat. " + matriculaFormatada(f.matricula));
            mat.setForeground(AMARELO);
            cab.add(nome, BorderLayout.CENTER);
            cab.add(mat, BorderLayout.EAST);

            String rotuloExtra = f instanceof FuncionarioComissao ? "Valor da comissão"
                    : f instanceof FuncionarioProducao ? "Valor da produtividade" : "Valor adicional";
            JPanel corpo = new JPanel(new GridLayout(0, 1));
            corpo.setOpaque(false);
            corpo.setBorder(new EmptyBorder(2, 14, 8, 14));
            corpo.add(linha("Tipo", TITULOS.get(f.tipo()), CINZA_800));
            corpo.add(linha("Salário base", moeda(f.salario), CINZA_800));
            corpo.add(linha("Benefício adicional", f.beneficio(), CINZA_800));
            corpo.add(linha(rotuloExtra, moeda(f.extra()), AMBAR));
            corpo.add(linha("Faltas", String.valueOf(f.faltas), f.faltas > 0 ? VERMELHO : CINZA_800));

            p.add(cab, BorderLayout.NORTH);
            p.add(corpo, BorderLayout.CENTER);
            return p;
        }

        private void atualizarResumo() {
            int total = funcionarios.size();
            double budget = 0;
            for (Funcionario f : funcionarios) budget += f.salarioFinal();
            valorTotal.setText(String.valueOf(total));
            valorBudget.setText(moeda(budget));
            valorMedia.setText(moeda(total == 0 ? 0 : budget / total));
        }
    }

    // ===================== PROGRAMA =====================
    static void definirFonte(Font fonte) {
        for (Object chave : Collections.list(UIManager.getDefaults().keys())) {
            if (UIManager.get(chave) instanceof FontUIResource) {
                UIManager.put(chave, new FontUIResource(fonte));
            }
        }
    }

    public static void main(String[] args) {
        try {
            UIManager.setLookAndFeel(UIManager.getCrossPlatformLookAndFeelClassName());
        } catch (Exception e) {
            e.printStackTrace();
        }
        definirFonte(new Font("Segoe UI", Font.PLAIN, 14));
        UIManager.put("OptionPane.background", BRANCO);
        UIManager.put("Panel.background", BRANCO);
        UIManager.put("Button.select", AMARELO_CLARO);
        SwingUtilities.invokeLater(() -> new Janela().setVisible(true));
    }
}
