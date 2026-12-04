package com.usuario.ms_usuario;
import com.usuario.ms_usuario.dto.LoginRequestDTO;
import com.usuario.ms_usuario.dto.LoginResponseDTO;
import com.usuario.ms_usuario.dto.UsuarioRegistroDTO;
import com.usuario.ms_usuario.dto.UsuarioResponseDTO;
import com.usuario.ms_usuario.model.RolUsuario;
import com.usuario.ms_usuario.model.UsuarioModel;
import com.usuario.ms_usuario.repository.UsuarioRepository;
import com.usuario.ms_usuario.service.TokenService;
import com.usuario.ms_usuario.service.UsuarioService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class PruebaUsuario {
 @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private TokenService tokenService;

    private UsuarioService usuarioService;

    private UsuarioModel usuarioBase;

    @BeforeEach
    void setUp() {
        lenient().when(passwordEncoder.encode(anyString())).thenReturn("encoded-password");
        usuarioService = new UsuarioService(usuarioRepository, passwordEncoder, tokenService);

        usuarioBase = new UsuarioModel();
        usuarioBase.setId(1L);
        usuarioBase.setNombre("Brandon");
        usuarioBase.setEmail("brandon@pixeltoys.cl");
        usuarioBase.setPasswordHash("encoded-password");
        usuarioBase.setRol(RolUsuario.USUARIO);
        usuarioBase.setFechaCreacion(Instant.now());
        usuarioBase.setFavoritos(new HashSet<>(Set.of(105L, 101L)));
    }

    @Test
    void registrar_nuevoUsuario_normalizaEmailAsignaRolUsuarioYGuarda() {
        UsuarioRegistroDTO req = new UsuarioRegistroDTO();
        req.setNombre("  Brandon  ");
        req.setEmail("  BRANDON@PIXELTOYS.CL  ");
        req.setPassword("claveSegura123");

        when(usuarioRepository.existsByEmail("brandon@pixeltoys.cl")).thenReturn(false);
        when(usuarioRepository.saveAndFlush(any(UsuarioModel.class))).thenAnswer(invocation -> {
            UsuarioModel guardado = invocation.getArgument(0);
            guardado.setId(1L);
            guardado.setFechaCreacion(Instant.now());
            return guardado;
        });

        UsuarioResponseDTO res = usuarioService.registrar(req);

        assertNotNull(res);
        assertEquals(1L, res.getId());
        assertEquals("Brandon", res.getNombre());
        assertEquals("brandon@pixeltoys.cl", res.getEmail());
        assertEquals(RolUsuario.USUARIO, res.getRol());
        verify(usuarioRepository, times(1)).saveAndFlush(any(UsuarioModel.class));
    }

    @Test
    void registrar_emailDuplicado_lanzaConflict() {
        UsuarioRegistroDTO req = new UsuarioRegistroDTO();
        req.setNombre("Brandon");
        req.setEmail("brandon@pixeltoys.cl");
        req.setPassword("claveSegura123");

        when(usuarioRepository.existsByEmail("brandon@pixeltoys.cl")).thenReturn(true);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> usuarioService.registrar(req)
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(usuarioRepository, never()).saveAndFlush(any());
    }

    @Test
    void login_credencialesValidas_retornaTokenYUsuario() {
        LoginRequestDTO req = new LoginRequestDTO();
        req.setEmail("brandon@pixeltoys.cl");
        req.setPassword("claveSegura123");

        when(usuarioRepository.findByEmail("brandon@pixeltoys.cl")).thenReturn(Optional.of(usuarioBase));
        when(passwordEncoder.matches("claveSegura123", "encoded-password")).thenReturn(true);
        when(tokenService.crearToken(usuarioBase)).thenReturn("jwt-token-prueba");
        when(tokenService.getDuracionSegundos()).thenReturn(3600L);

        LoginResponseDTO res = usuarioService.login(req);

        assertNotNull(res);
        assertEquals("jwt-token-prueba", res.getToken());
        assertEquals("Bearer", res.getTipoToken());
        assertEquals(3600L, res.getExpiraEnSegundos());
        assertEquals("brandon@pixeltoys.cl", res.getUsuario().getEmail());
    }

    @Test
    void login_passwordIncorrecta_lanzaUnauthorized() {
        LoginRequestDTO req = new LoginRequestDTO();
        req.setEmail("brandon@pixeltoys.cl");
        req.setPassword("malaClave");

        when(usuarioRepository.findByEmail("brandon@pixeltoys.cl")).thenReturn(Optional.of(usuarioBase));
        when(passwordEncoder.matches("malaClave", "encoded-password")).thenReturn(false);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> usuarioService.login(req)
        );

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
        verify(tokenService, never()).crearToken(any());
    }

    @Test
    void obtenerFavoritos_retornaOrdenados() {
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(usuarioBase));

        List<Long> favoritos = usuarioService.obtenerFavoritos(1L);

        assertEquals(List.of(101L, 105L), favoritos);
    }

    @Test
    void agregarFavorito_agregaSinDuplicarYRetornaOrdenados() {
        when(usuarioRepository.buscarParaActualizar(1L)).thenReturn(Optional.of(usuarioBase));

        List<Long> favoritos = usuarioService.agregarFavorito(1L, 103L);

        assertEquals(List.of(101L, 103L, 105L), favoritos);
    }
}
