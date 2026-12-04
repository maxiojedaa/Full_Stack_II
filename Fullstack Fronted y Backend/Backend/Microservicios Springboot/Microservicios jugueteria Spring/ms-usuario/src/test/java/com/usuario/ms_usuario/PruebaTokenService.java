package com.usuario.ms_usuario;
import com.usuario.ms_usuario.model.RolUsuario;
import com.usuario.ms_usuario.model.UsuarioModel;
import com.usuario.ms_usuario.service.TokenService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class PruebaTokenService {
    @Mock
    private JwtEncoder jwtEncoder;

    private TokenService tokenService;
    private UsuarioModel usuarioBase;

    @BeforeEach
    void setUp() {
        tokenService = new TokenService(jwtEncoder, 3600L);

        usuarioBase = new UsuarioModel();
        usuarioBase.setId(42L);
        usuarioBase.setEmail("brandon@pixeltoys.cl");
        usuarioBase.setRol(RolUsuario.USUARIO);
    }

    @Test
    void constructor_duracionCeroONegativa_lanzaIllegalArgumentException() {
        assertThrows(IllegalArgumentException.class, () -> new TokenService(jwtEncoder, 0L));
        assertThrows(IllegalArgumentException.class, () -> new TokenService(jwtEncoder, -10L));
    }

    @Test
    void getDuracionSegundos_retornaDuracionConfigurada() {
        assertEquals(3600L, tokenService.getDuracionSegundos());
    }

    @Test
    void crearToken_generaJwtConClaimsYRetornaTokenValue() {
        Instant ahora = Instant.now();
        Jwt jwtMock = Jwt.withTokenValue("token-jwt-generado")
                .header("alg", "HS256")
                .subject("42")
                .issuer("ms-usuario")
                .issuedAt(ahora)
                .expiresAt(ahora.plusSeconds(3600L))
                .claim("roles", List.of("USUARIO"))
                .build();

        ArgumentCaptor<JwtEncoderParameters> captor = ArgumentCaptor.forClass(JwtEncoderParameters.class);
        when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(jwtMock);

        String token = tokenService.crearToken(usuarioBase);

        assertNotNull(token);
        assertEquals("token-jwt-generado", token);

        verify(jwtEncoder, times(1)).encode(captor.capture());
        JwtEncoderParameters parametros = captor.getValue();
        assertEquals(MacAlgorithm.HS256.getName(), parametros.getJwsHeader().getAlgorithm().getName());
        assertEquals("ms-usuario", parametros.getClaims().getIssuer().toString());
        assertEquals("42", parametros.getClaims().getSubject());
        assertEquals(List.of("USUARIO"), parametros.getClaims().getClaim("roles"));
        assertEquals(Map.of(), Map.of());
    }
}
